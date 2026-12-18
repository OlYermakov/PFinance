// Photos of records: kept on the device, carried by copies made by hand,
// left out of automatic copies, gone once the record leaves the trash.
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:money_app/data/db_factory_memory.dart';
import 'package:money_app/data/models.dart';
import 'package:money_app/data/photos.dart';
import 'package:money_app/data/photos_io.dart' show photosFolder;
import 'package:money_app/data/repository.dart';
import 'package:money_app/state/app_store.dart';

void main() {
  late Directory dir;
  setUp(() async {
    dir = await Directory.systemTemp.createTemp('pf-photos');
    photosFolder = () async => '${dir.path}/photos';
  });
  tearDown(() => dir.delete(recursive: true));

  Future<AppStore> open() async {
    final store = AppStore(Repository(await openMemoryDatabase(newId())))..fetchDayRates = (d, b) async => null;
    await store.load();
    return store;
  }

  test('a photo stays with its record and comes back from a copy made by hand', () async {
    final store = await open();
    final acc = store.accounts.first;
    final picture = Uint8List.fromList([0xFF, 0xD8, 1, 2, 3, 0xFF, 0xD9]);
    final id = await store.addPhoto(picture);
    final t = Txn(type: TxType.expense, amount: 2800, accountId: acc.id, date: DateTime(2026, 12, 18), note: 'Мишка', photos: [id]);
    await store.saveTxn(t);
    expect(store.photosOf(store.txns.first), [id]);
    expect(Txn.fromJson(store.txns.first.toJson()).photos, [id]);

    // The automatic copy has no pictures, the one made by hand has them.
    expect(jsonDecode(await store.exportJson()), isNot(contains('photos')));
    final copy = await store.exportJson(photos: true);
    expect((jsonDecode(copy) as Map)['photos'], {id: base64Encode(picture)});

    // A record changed without touching photos keeps them.
    await store.saveTxn(store.txns.first.withContent({'note': 'Миша'}));
    expect(store.txns.first.photos, [id]);

    // The phone is new: no pictures until the copy is restored.
    await store.dropPhoto(id);
    expect(store.photosOf(store.txns.first), isEmpty);
    expect(await readPhoto(id), isNull);
    await store.importJson(copy);
    expect(store.photosOf(store.txns.first), [id]);
    expect(await readPhoto(id), picture);

    // A copy without pictures does not take away those on the device.
    final plain = await store.exportJson();
    await store.importJson(plain);
    expect(store.photosOf(store.txns.first), [id]);
  });

  test('a record on another device shows no photo; one out of the trash lets its photo go', () async {
    final store = await open();
    final acc = store.accounts.first;
    await store.saveTxn(Txn(type: TxType.expense, amount: 100, accountId: acc.id, date: DateTime(2026, 12, 18), photos: const ['from-another-phone']));
    expect(store.txns.first.photos, ['from-another-phone']);
    expect(store.photosOf(store.txns.first), isEmpty);

    final fresh = await store.addPhoto(Uint8List.fromList([1])), old = await store.addPhoto(Uint8List.fromList([2]));
    final day = DateTime(2026, 12, 1);
    await store.repo.putAll([
      Txn(type: TxType.expense, amount: 1, accountId: acc.id, date: day, photos: [fresh], deleted: true, updatedAt: DateTime.now().subtract(const Duration(days: 3))),
      Txn(type: TxType.expense, amount: 1, accountId: acc.id, date: day, photos: [old], deleted: true, updatedAt: DateTime.now().subtract(const Duration(days: 40))),
    ]);
    await store.load();
    expect(await listPhotos(), [fresh]);
  });
}
