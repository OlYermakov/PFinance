"""Fills the App Store page of PFinance through the App Store Connect API.

Run by .github/workflows/appstore.yml with the ASC_* secrets. Steps:
  probe  – print what App Store Connect has now (read only)
  meta   – languages, texts, links, category, age rating, price, review notes
  shots  – replace iPhone 6.9" and iPad 13" screenshots from tool/appstore/shots
  build  – attach the newest processed build that matches the version
  testflight  – external tester group with a public link, texts in 7 languages
  beta_submit – send the newest build to Beta App Review (only on the owner's word)
Never submits the version for review: that stays a person's decision.
"""
import hashlib
import json
import os
import sys
import time

import jwt
import requests

API = 'https://api.appstoreconnect.apple.com'
BUNDLE = 'com.northbeamapps.pfinance'
HERE = os.path.dirname(os.path.abspath(__file__))
# Our language codes → App Store Connect locales.
LOCALES = {'en': 'en-US', 'uk': 'uk', 'de': 'de-DE', 'pl': 'pl', 'es': 'es-ES', 'fr': 'fr-FR', 'it': 'it'}

_tok = {'t': 0, 'v': ''}


def token():
    now = int(time.time())
    if now - _tok['t'] > 600:
        _tok['v'] = jwt.encode(
            {'iss': os.environ['ASC_ISSUER_ID'], 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'},
            os.environ['ASC_KEY_P8'], algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
        _tok['t'] = now
    return _tok['v']


def call(method, path, body=None, params=None, ok_errors=False):
    url = path if path.startswith('http') else API + path
    for attempt in range(4):
        r = requests.request(method, url, params=params, json=body,
                             headers={'Authorization': 'Bearer ' + token()}, timeout=60)
        if r.status_code in (429, 500, 502, 503, 504):
            time.sleep(3 * (attempt + 1))
            continue
        break
    if r.status_code >= 400:
        msg = f'{method} {url.replace(API, "")} → {r.status_code}: {r.text[:1500]}'
        if ok_errors:
            print('  ! ' + msg)
            return None
        raise SystemExit(msg)
    return r.json() if r.text else {}


def get_all(path, params=None):
    out, nxt = [], path
    while nxt:
        j = call('GET', nxt, params=params)
        out += j.get('data', [])
        nxt = j.get('links', {}).get('next')
        params = None
    return out


def app():
    a = call('GET', '/v1/apps', params={'filter[bundleId]': BUNDLE})['data']
    if not a:
        raise SystemExit('App not found for ' + BUNDLE)
    return a[0]


def app_info(app_id):
    infos = get_all(f'/v1/apps/{app_id}/appInfos')
    # The editable one is the info that is not READY_FOR_DISTRIBUTION yet.
    infos.sort(key=lambda i: i['attributes'].get('appStoreState') == 'READY_FOR_SALE')
    return infos[0]


def version(app_id, want=None):
    vs = get_all(f'/v1/apps/{app_id}/appStoreVersions', params={'filter[platform]': 'IOS'})
    edit = [v for v in vs if v['attributes']['appStoreState'] in
            ('PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED')]
    if edit:
        v = edit[0]
        if want and v['attributes']['versionString'] != want:
            call('PATCH', f'/v1/appStoreVersions/{v["id"]}', {'data': {
                'type': 'appStoreVersions', 'id': v['id'], 'attributes': {'versionString': want}}})
            print(f'version {v["attributes"]["versionString"]} → {want}')
        return v
    if not want:
        raise SystemExit('No editable App Store version')
    return call('POST', '/v1/appStoreVersions', {'data': {
        'type': 'appStoreVersions', 'attributes': {'platform': 'IOS', 'versionString': want},
        'relationships': {'app': {'data': {'type': 'apps', 'id': app_id}}}}})['data']


def app_version_string():
    src = open(os.path.join(HERE, '..', '..', 'lib', 'ui', 'more_page.dart'), encoding='utf-8').read()
    return src.split("const appVersion = 'v", 1)[1].split("'", 1)[0]


# ---------------------------------------------------------------- probe

def probe():
    a = app()
    print('app', a['id'], json.dumps(a['attributes'], ensure_ascii=False))
    info = app_info(a['id'])
    print('appInfo', info['id'], json.dumps(info['attributes'], ensure_ascii=False))
    for l in get_all(f'/v1/appInfos/{info["id"]}/appInfoLocalizations'):
        print('  info loc', l['attributes']['locale'], l['attributes'].get('name'), '|', l['attributes'].get('subtitle'))
    for v in get_all(f'/v1/apps/{a["id"]}/appStoreVersions'):
        print('version', v['id'], v['attributes']['platform'], v['attributes']['versionString'], v['attributes']['appStoreState'])
        for l in get_all(f'/v1/appStoreVersions/{v["id"]}/appStoreVersionLocalizations'):
            line = []
            for st in get_all(f'/v1/appStoreVersionLocalizations/{l["id"]}/appScreenshotSets'):
                shots_ = get_all(f'/v1/appScreenshotSets/{st["id"]}/appScreenshots')
                states = sorted({(x['attributes'].get('assetDeliveryState') or {}).get('state', '?') for x in shots_})
                line.append(f"{st['attributes']['screenshotDisplayType']}={len(shots_)} {states}")
            print('  version loc', l['attributes']['locale'], '; '.join(line))
        b = call('GET', f'/v1/appStoreVersions/{v["id"]}/build', ok_errors=True)
        print('  build:', (b or {}).get('data') and b['data']['attributes']['version'])
    for b in call('GET', '/v1/builds', params={'filter[app]': a['id'], 'sort': '-uploadedDate', 'limit': 5,
                                                'include': 'preReleaseVersion'}).get('data', []):
        print('build', b['attributes']['version'], b['attributes']['processingState'], b['attributes']['uploadedDate'])
    print('price schedule:', 'yes' if call('GET', f'/v1/apps/{a["id"]}/appPriceSchedule', ok_errors=True) else 'no')
    print('availability:', 'yes' if call('GET', f'/v1/apps/{a["id"]}/appAvailabilityV2', ok_errors=True) else 'no')


# ---------------------------------------------------------------- meta

def upsert_loc(kind, parent_rel, parent_id, existing, locale, attrs):
    if locale in existing:
        call('PATCH', f'/v1/{kind}/{existing[locale]}', {'data': {'type': kind, 'id': existing[locale], 'attributes': attrs}})
    else:
        call('POST', f'/v1/{kind}', {'data': {'type': kind, 'attributes': dict(attrs, locale=locale),
                                              'relationships': {parent_rel: {'data': {'type': parent_rel + 's', 'id': parent_id}}}}})


def meta():
    m = json.load(open(os.path.join(HERE, 'meta.json'), encoding='utf-8'))
    a = app()
    app_id = a['id']
    primary = a['attributes']['primaryLocale']
    info = app_info(app_id)

    # Name, subtitle and privacy link live on the app info.
    ex = {l['attributes']['locale']: l['id'] for l in get_all(f'/v1/appInfos/{info["id"]}/appInfoLocalizations')}
    for lang, loc in sorted(LOCALES.items(), key=lambda x: x[1] != primary):
        t = m['locales'][lang]
        print('info', loc)
        upsert_loc('appInfoLocalizations', 'appInfo', info['id'], ex, loc,
                   {'name': t['name'], 'subtitle': t['subtitle'], 'privacyPolicyUrl': t['privacy']})

    # Category.
    call('PATCH', f'/v1/appInfos/{info["id"]}', {'data': {'type': 'appInfos', 'id': info['id'], 'relationships': {
        'primaryCategory': {'data': {'type': 'appCategories', 'id': 'FINANCE'}},
        'secondaryCategory': {'data': {'type': 'appCategories', 'id': 'PRODUCTIVITY'}}}}}, ok_errors=True)
    call('PATCH', f'/v1/apps/{app_id}', {'data': {'type': 'apps', 'id': app_id, 'attributes': {
        'contentRightsDeclaration': 'DOES_NOT_USE_THIRD_PARTY_CONTENT'}}}, ok_errors=True)

    # Age rating: nothing objectionable anywhere → 4+. Apple keeps adding
    # questions, so the type of an unknown one is learnt from its error.
    age = call('GET', f'/v1/appInfos/{info["id"]}/ageRatingDeclaration', ok_errors=True)
    if age:
        d = age['data']
        skip = ('kidsAgeBand', 'ageRatingOverride', 'ageRatingOverrideV2', 'koreaAgeRatingOverride',
                'developerAgeRatingInfoUrl', 'gracRatingClassificationNumber')
        attrs = {k: (False if isinstance(v, bool) else 'NONE') for k, v in d['attributes'].items() if k not in skip}
        for _ in range(4):
            r = requests.patch(f'{API}/v1/ageRatingDeclarations/{d["id"]}', timeout=60,
                               headers={'Authorization': 'Bearer ' + token()},
                               json={'data': {'type': 'ageRatingDeclarations', 'id': d['id'], 'attributes': attrs}})
            if r.status_code < 400:
                print('age rating: 4+ answers saved')
                break
            changed = False
            for e in r.json().get('errors', []):
                k = e.get('source', {}).get('pointer', '').rsplit('/', 1)[-1]
                if k in attrs and 'BOOLEAN' in e.get('detail', ''):
                    attrs[k] = False; changed = True
                elif k in attrs and 'STRING' in e.get('detail', ''):
                    attrs[k] = 'NONE'; changed = True
                elif k in attrs:
                    attrs.pop(k); changed = True
            if not changed:
                print('  ! age rating:', r.text[:1500])
                break

    # Version texts (the version number itself is left as it is).
    v = version(app_id)
    call('PATCH', f'/v1/appStoreVersions/{v["id"]}', {'data': {'type': 'appStoreVersions', 'id': v['id'],
                                                                'attributes': {'copyright': m['copyright']}}}, ok_errors=True)
    ex = {l['attributes']['locale']: l['id'] for l in get_all(f'/v1/appStoreVersions/{v["id"]}/appStoreVersionLocalizations')}
    for lang, loc in sorted(LOCALES.items(), key=lambda x: x[1] != primary):
        t = m['locales'][lang]
        print('version', loc)
        upsert_loc('appStoreVersionLocalizations', 'appStoreVersion', v['id'], ex, loc, {
            'description': t['description'], 'keywords': t['keywords'], 'promotionalText': t['promo'],
            'supportUrl': t['support'], 'marketingUrl': t['marketing']})

    # Review notes (contact details are the owner's to fill in).
    rd = call('GET', f'/v1/appStoreVersions/{v["id"]}/appStoreReviewDetail', ok_errors=True)
    attrs = {'notes': m['reviewNotes'], 'demoAccountRequired': False}
    if rd and rd.get('data'):
        call('PATCH', f'/v1/appStoreReviewDetails/{rd["data"]["id"]}', {'data': {'type': 'appStoreReviewDetails', 'id': rd['data']['id'], 'attributes': attrs}}, ok_errors=True)
    else:
        call('POST', '/v1/appStoreReviewDetails', {'data': {'type': 'appStoreReviewDetails', 'attributes': attrs,
              'relationships': {'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': v['id']}}}}}, ok_errors=True)

    price(app_id)
    availability(app_id)


def price(app_id):
    sched = call('GET', f'/v1/apps/{app_id}/appPriceSchedule', ok_errors=True)
    if sched:
        man = call('GET', f'/v1/appPriceSchedules/{sched["data"]["id"]}/manualPrices',
                   params={'include': 'appPricePoint'}, ok_errors=True)
        if man and man.get('data'):
            pp = [i for i in man.get('included', []) if i['type'] == 'appPricePoints']
            print('price set:', [p['attributes'].get('customerPrice') for p in pp])
            return
    pts = call('GET', f'/v1/apps/{app_id}/appPricePoints', params={'filter[territory]': 'USA', 'limit': 200})['data']
    free = [p for p in pts if float(p['attributes']['customerPrice']) == 0][0]
    call('POST', '/v1/appPriceSchedules', {
        'data': {'type': 'appPriceSchedules', 'relationships': {
            'app': {'data': {'type': 'apps', 'id': app_id}},
            'baseTerritory': {'data': {'type': 'territories', 'id': 'USA'}},
            'manualPrices': {'data': [{'type': 'appPrices', 'id': '${price1}'}]}}},
        'included': [{'type': 'appPrices', 'id': '${price1}', 'attributes': {'startDate': None},
                      'relationships': {'appPricePoint': {'data': {'type': 'appPricePoints', 'id': free['id']}}}}]},
        ok_errors=True)
    print('price: free')


def availability(app_id):
    if call('GET', f'/v1/apps/{app_id}/appAvailabilityV2', ok_errors=True) and not os.environ.get('FORCE_AVAIL'):
        print('availability already set')
        return
    terr = get_all('/v1/territories', params={'limit': 200})
    inc = [{'type': 'territoryAvailabilities', 'id': f'${{t{i}}}', 'attributes': {'available': True},
            'relationships': {'territory': {'data': {'type': 'territories', 'id': t['id']}}}} for i, t in enumerate(terr)]
    call('POST', '/v2/appAvailabilities', {
        'data': {'type': 'appAvailabilities', 'attributes': {'availableInNewTerritories': True}, 'relationships': {
            'app': {'data': {'type': 'apps', 'id': app_id}},
            'territoryAvailabilities': {'data': [{'type': 'territoryAvailabilities', 'id': x['id']} for x in inc]}}},
        'included': inc}, ok_errors=True)
    print(f'availability: {len(terr)} territories')


# ---------------------------------------------------------------- screenshots

SETS = {'iphone': 'APP_IPHONE_67', 'ipad': 'APP_IPAD_PRO_3GEN_129'}


def upload_shot(set_id, path):
    data = open(path, 'rb').read()
    s = call('POST', '/v1/appScreenshots', {'data': {'type': 'appScreenshots', 'attributes': {
        'fileName': os.path.basename(path), 'fileSize': len(data)},
        'relationships': {'appScreenshotSet': {'data': {'type': 'appScreenshotSets', 'id': set_id}}}}})['data']
    for op in s['attributes']['uploadOperations']:
        part = data[op['offset']:op['offset'] + op['length']]
        h = {x['name']: x['value'] for x in op.get('requestHeaders', [])}
        for attempt in range(4):
            r = requests.request(op['method'], op['url'], headers=h, data=part, timeout=120)
            if r.status_code < 400:
                break
            time.sleep(3)
        else:
            raise SystemExit(f'upload part failed {r.status_code}')
    call('PATCH', f'/v1/appScreenshots/{s["id"]}', {'data': {'type': 'appScreenshots', 'id': s['id'], 'attributes': {
        'uploaded': True, 'sourceFileChecksum': hashlib.md5(data).hexdigest()}}})


def shots():
    a = app()
    v = version(a['id'])
    locs = {l['attributes']['locale']: l['id'] for l in get_all(f'/v1/appStoreVersions/{v["id"]}/appStoreVersionLocalizations')}
    only = os.environ.get('LANGS', '').split()
    for lang, loc in LOCALES.items():
        if only and lang not in only:
            continue
        if loc not in locs:
            print('skip', loc, '(no version localization; run meta first)')
            continue
        sets = {s['attributes']['screenshotDisplayType']: s['id'] for s in get_all(f'/v1/appStoreVersionLocalizations/{locs[loc]}/appScreenshotSets')}
        for dev, kind in SETS.items():
            folder = os.path.join(HERE, 'shots', lang, dev)
            if not os.path.isdir(folder):
                continue
            files = sorted(f for f in os.listdir(folder) if f.endswith(('.png', '.jpg')))
            if kind in sets:
                for old in get_all(f'/v1/appScreenshotSets/{sets[kind]}/appScreenshots'):
                    call('DELETE', f'/v1/appScreenshots/{old["id"]}')
                set_id = sets[kind]
            else:
                set_id = call('POST', '/v1/appScreenshotSets', {'data': {'type': 'appScreenshotSets', 'attributes': {'screenshotDisplayType': kind},
                              'relationships': {'appStoreVersionLocalization': {'data': {'type': 'appStoreVersionLocalizations', 'id': locs[loc]}}}}})['data']['id']
            for f in files:
                upload_shot(set_id, os.path.join(folder, f))
            print(f'{loc} {dev}: {len(files)} uploaded')


# ---------------------------------------------------------------- build

def build():
    a = app()
    want = os.environ.get('VERSION') or app_version_string()
    v = version(a['id'], want)
    bs = call('GET', '/v1/builds', params={'filter[app]': a['id'], 'filter[preReleaseVersion.version]': want,
                                            'filter[processingState]': 'VALID', 'sort': '-uploadedDate', 'limit': 1})['data']
    if not bs:
        raise SystemExit(f'No processed build {want} yet')
    call('PATCH', f'/v1/appStoreVersions/{v["id"]}/relationships/build', {'data': {'type': 'builds', 'id': bs[0]['id']}})
    print('build attached:', want, bs[0]['attributes']['version'])


# ---------------------------------------------------------------- TestFlight

def latest_build(app_id):
    bs = call('GET', '/v1/builds', params={'filter[app]': app_id, 'filter[processingState]': 'VALID',
                                            'sort': '-uploadedDate', 'limit': 1})['data']
    return bs[0] if bs else None


def testflight():
    """External tester group with a public link; texts in 7 languages.
    Sending a build to Beta App Review is a separate step (beta_submit)."""
    m = json.load(open(os.path.join(HERE, 'meta.json'), encoding='utf-8'))
    a = app()
    app_id = a['id']
    ex = {l['attributes']['locale']: l['id'] for l in get_all(f'/v1/apps/{app_id}/betaAppLocalizations')}
    for lang, loc in LOCALES.items():
        t, s = m['beta'][lang], m['locales'][lang]
        attrs = {'description': t['description'], 'feedbackEmail': 'northbeam.apps@gmail.com',
                 'marketingUrl': s['marketing'], 'privacyPolicyUrl': s['privacy']}
        if loc in ex:
            call('PATCH', f'/v1/betaAppLocalizations/{ex[loc]}', {'data': {'type': 'betaAppLocalizations', 'id': ex[loc], 'attributes': attrs}}, ok_errors=True)
        else:
            call('POST', '/v1/betaAppLocalizations', {'data': {'type': 'betaAppLocalizations', 'attributes': dict(attrs, locale=loc),
                  'relationships': {'app': {'data': {'type': 'apps', 'id': app_id}}}}}, ok_errors=True)
        print('beta info', loc)

    groups = get_all(f'/v1/apps/{app_id}/betaGroups')
    g = next((x for x in groups if x['attributes']['name'] == m['betaGroup']), None)
    if not g:
        g = call('POST', '/v1/betaGroups', {'data': {'type': 'betaGroups', 'attributes': {
            'name': m['betaGroup'], 'publicLinkEnabled': True, 'publicLinkLimitEnabled': False, 'feedbackEnabled': True},
            'relationships': {'app': {'data': {'type': 'apps', 'id': app_id}}}}})['data']
        print('group created')
    elif not g['attributes'].get('publicLinkEnabled'):
        call('PATCH', f'/v1/betaGroups/{g["id"]}', {'data': {'type': 'betaGroups', 'id': g['id'], 'attributes': {
            'publicLinkEnabled': True, 'publicLinkLimitEnabled': False}}}, ok_errors=True)

    b = latest_build(app_id)
    if b:
        ex = {l['attributes']['locale']: l['id'] for l in get_all(f'/v1/builds/{b["id"]}/betaBuildLocalizations')}
        for lang, loc in LOCALES.items():
            attrs = {'whatsNew': m['beta'][lang]['whatsNew']}
            if loc in ex:
                call('PATCH', f'/v1/betaBuildLocalizations/{ex[loc]}', {'data': {'type': 'betaBuildLocalizations', 'id': ex[loc], 'attributes': attrs}}, ok_errors=True)
            else:
                call('POST', '/v1/betaBuildLocalizations', {'data': {'type': 'betaBuildLocalizations', 'attributes': dict(attrs, locale=loc),
                      'relationships': {'build': {'data': {'type': 'builds', 'id': b['id']}}}}}, ok_errors=True)
        call('POST', f'/v1/betaGroups/{g["id"]}/relationships/builds', {'data': [{'type': 'builds', 'id': b['id']}]}, ok_errors=True)
        print('build in group:', b['attributes']['version'])
    g = call('GET', f'/v1/betaGroups/{g["id"]}')['data']
    print('group:', g['attributes']['name'], '| public link:', g['attributes'].get('publicLink'))
    rd = call('GET', f'/v1/apps/{app_id}/betaAppReviewDetail', ok_errors=True)
    if rd:
        at = rd['data']['attributes']
        print('beta review contact set:', bool(at.get('contactEmail') and at.get('contactPhone')), '| demo account required:', at.get('demoAccountRequired'))
    if b:
        sub = call('GET', f'/v1/builds/{b["id"]}/betaAppReviewSubmission', ok_errors=True)
        print('beta review:', (sub or {}).get('data') and sub['data']['attributes'].get('betaReviewState'))


def beta_submit():
    a = app()
    b = latest_build(a['id'])
    call('POST', '/v1/betaAppReviewSubmissions', {'data': {'type': 'betaAppReviewSubmissions',
         'relationships': {'build': {'data': {'type': 'builds', 'id': b['id']}}}}})
    print('build', b['attributes']['version'], 'sent to Beta App Review')


if __name__ == '__main__':
    for step in sys.argv[1:]:
        print(f'== {step}')
        {'probe': probe, 'meta': meta, 'shots': shots, 'build': build, 'testflight': testflight, 'beta_submit': beta_submit}[step]()
