import 'dart:typed_data';

import 'dart:convert';

import 'package:excel/excel.dart';
import 'package:file_saver/file_saver.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

import '../data/models.dart';
import 'format.dart';
import 'widgets.dart' show chooseOption;
import '../state/app_store.dart';
import '../l10n/l10n.dart';

/// Builds an .xlsx in the export layout the PF dashboard already imports
/// (Period, Accounts, Category, Subcategory, Note, EUR, Income/Expense,
/// Description, Amount, Currency, Accounts). Transfers become a
/// Transfer-Out / Transfer-In pair, the counter-account is in Category.
Uint8List buildPfWorkbook(AppStore store, {DateTime? from, DateTime? to, List<Txn>? txns}) {
  final excel = Excel.createExcel();
  final sheetName = excel.getDefaultSheet() ?? 'Sheet1';
  final sheet = excel[sheetName];
  // In the interface language; in English they are the PF dashboard's own.
  final headers = [
    tr('Період'),
    tr('Рахунки'),
    tr('Категорія'),
    tr('Підкатегорія'),
    tr('Нотатка'),
    'EUR',
    tr('Дохід/Витрати'),
    tr('Опис'),
    tr('Сума'),
    tr('Валюта'),
    tr('Рахунки'),
  ];
  sheet.appendRow([for (final h in headers) TextCellValue(h)]);
  final df = DateFormat('dd.MM.yyyy, HH:mm:ss');

  double major(int minor, String cur) => minor / 100;
  CellValue? eur(int minor, String cur, [Txn? src]) {
    if (cur == 'EUR') return DoubleCellValue(major(minor, cur));
    // the rate of the record's day when known
    if (src != null && src.atBase != null && src.atBaseCur == 'EUR') return DoubleCellValue(src.atBase! / 100);
    if (store.baseCurrency == 'EUR' && store.prefs.rates.containsKey(cur)) {
      return DoubleCellValue(store.toBase(minor, cur) / 100);
    }
    return null;
  }

  void row(DateTime d, String acc, String cat, String sub, String note, String type, int minor, String cur, [Txn? src]) {
    final amount = DoubleCellValue(major(minor, cur));
    sheet.appendRow([
      TextCellValue(df.format(d)),
      TextCellValue(acc),
      TextCellValue(cat),
      TextCellValue(sub),
      TextCellValue(note),
      eur(minor, cur, src),
      TextCellValue(type),
      TextCellValue(''),
      amount,
      TextCellValue(cur),
      amount,
    ]);
  }

  final list = [...(txns ?? store.txns.where((t) => (from == null || !t.date.isBefore(from)) && (to == null || t.date.isBefore(to))))]
    ..sort((a, b) => a.date.compareTo(b.date));
  for (final t in list) {
    final acc = store.account(t.accountId);
    final cur = acc?.currency ?? store.baseCurrency;
    switch (t.type) {
      case TxType.income || TxType.expense:
        final c = store.category(t.categoryId);
        final top = store.topCategory(t.categoryId);
        final sub = c != null && top != null && c.id != top.id ? c.name : '';
        row(
          t.date,
          acc?.name ?? '',
          top?.name ?? '',
          sub,
          [t.note, t.partNote].where((s) => s.isNotEmpty).join(' · '),
          t.type == TxType.income ? 'Income' : 'Exp.',
          t.amount,
          cur,
          t,
        );
      case TxType.transfer:
        final dst = store.account(t.toAccountId);
        row(t.date, acc?.name ?? '', dst?.name ?? '', '', t.note, 'Transfer-Out', t.amount, cur, t);
        row(t.date, dst?.name ?? '', acc?.name ?? '', '', t.note, 'Transfer-In', t.toAmount ?? t.amount, dst?.currency ?? cur);
    }
  }
  return Uint8List.fromList(excel.encode()!);
}

String _catName(AppStore store, Txn t) {
  final c = store.category(t.categoryId);
  final top = store.topCategory(t.categoryId);
  return c == null ? '' : (top != null && top.id != c.id ? '${top.name} / ${c.name}' : c.name);
}

String _typeName(Txn t) => switch (t.type) {
  TxType.income => tr('Дохід'),
  TxType.expense => tr('Витрати'),
  TxType.transfer => tr('Переказ'),
};

/// How a spreadsheet in the country of each interface language expects a CSV:
/// field separator, decimal mark and date pattern (Excel opens it as is).
const csvFormats = <String, ({String sep, String dec, String date})>{
  'uk': (sep: ';', dec: ',', date: 'dd.MM.yyyy'),
  'en': (sep: ',', dec: '.', date: 'MM/dd/yyyy'),
  'de': (sep: ';', dec: ',', date: 'dd.MM.yyyy'),
  'pl': (sep: ';', dec: ',', date: 'dd.MM.yyyy'),
  'es': (sep: ';', dec: ',', date: 'dd/MM/yyyy'),
  'fr': (sep: ';', dec: ',', date: 'dd/MM/yyyy'),
  'it': (sep: ';', dec: ',', date: 'dd/MM/yyyy'),
};

/// A plain CSV for any spreadsheet or finance service: one row per record in
/// the format of the interface language's country ([csvFormats]), UTF-8 with
/// a BOM so Cyrillic names survive.
Uint8List buildCsv(AppStore store, List<Txn> txns, {String? language}) {
  final fmt = csvFormats[language ?? lang] ?? csvFormats['uk']!;
  final base = store.baseCurrency;
  final special = RegExp('[${fmt.sep}"\n\r]');
  String cell(String v) => special.hasMatch(v) ? '"${v.replaceAll('"', '""')}"' : v;
  String num(int minor, String cur) {
    final d = decimalsOf(cur);
    var p = 1;
    for (var i = 0; i < d; i++) {
      p *= 10;
    }
    return (minor / p).toStringAsFixed(d).replaceAll('.', fmt.dec);
  }

  final df = DateFormat(fmt.date);
  final tf = DateFormat('HH:mm');
  final rows = <List<String>>[
    [
      tr('Дата'),
      tr('Час'),
      tr('Тип'),
      tr('Рахунок'),
      tr('На рахунок'),
      tr('Категорія'),
      tr('Нотатка'),
      tr('Сума'),
      tr('Валюта'),
      tr('Сума в {0}', [base]),
    ],
  ];
  final list = [...txns]..sort((a, b) => a.date.compareTo(b.date));
  for (final t in list) {
    final acc = store.account(t.accountId);
    final cur = acc?.currency ?? base;
    final sign = t.type == TxType.expense ? -1 : 1;
    rows.add([
      df.format(t.date),
      tf.format(t.date),
      _typeName(t),
      acc?.name ?? '',
      t.type == TxType.transfer ? (store.account(t.toAccountId)?.name ?? '') : '',
      _catName(store, t),
      [t.note, t.partNote].where((s) => s.isNotEmpty).join(' · '),
      num(sign * t.amount, cur),
      cur,
      num(sign * store.baseAmount(t), base),
    ]);
  }
  return Uint8List.fromList([0xEF, 0xBB, 0xBF, ...utf8.encode(rows.map((r) => r.map(cell).join(fmt.sep)).join('\r\n'))]);
}

final _noGlyph = RegExp(r'[̀-ͯ‍️☀-➿\u{1F000}-\u{1FAFF}]', unicode: true);

/// A printable report: totals, income and expenses by category with shares,
/// then every record. Manrope is embedded so Cyrillic and € print.
Future<Uint8List> buildPdfReport(AppStore store, List<Txn> txns, {required String period}) async {
  final regular = pw.Font.ttf(await rootBundle.load('assets/fonts/Manrope-400.ttf'));
  final bold = pw.Font.ttf(await rootBundle.load('assets/fonts/Manrope-700.ttf'));
  final base = store.baseCurrency;
  // Manrope lacks a couple of currency signs; the code prints instead.
  // Manrope has no «ʼ» (the Ukrainian apostrophe, U+02BC) and no emoji: they
  // would print as empty boxes, so the apostrophe becomes «’» and emoji go.
  String fix(String s) => s
      .replaceAll(' ', ' ')
      .replaceAll('₸', 'KZT')
      .replaceAll('₾', 'GEL')
      .replaceAll('ʼ', '’')
      .replaceAll('′', '’')
      .replaceAll(_noGlyph, '')
      .replaceAll(RegExp(r'  +'), ' ');
  String m(int minor, String cur, {bool sign = false}) => fix(money(minor, cur, sign: sign));

  const ink = PdfColor.fromInt(0xFF1B1E25);
  const grey = PdfColor.fromInt(0xFF6B7280);
  const line = PdfColor.fromInt(0xFFE3E5EA);
  const green = PdfColor.fromInt(0xFF16A34A);
  const red = PdfColor.fromInt(0xFFDC2626);
  const accent = PdfColor.fromInt(0xFF6C5CE7);

  final list = [...txns]..sort((a, b) => b.date.compareTo(a.date));
  final tot = store.totalsBase(list);
  final transfers = list.where((t) => t.type == TxType.transfer).fold(0, (s, t) => s + store.baseAmount(t));

  // Top-level categories by base amount, biggest first.
  List<(String, int)> byCat(TxType type) {
    final sums = <String, int>{};
    for (final t in list) {
      if (store.flowOf(t) != type) continue;
      final name = t.type == TxType.transfer ? tr('Переказ') : (store.topCategory(t.categoryId)?.name ?? tr('Без категорії'));
      sums[name] = (sums[name] ?? 0) + store.baseAmount(t);
    }
    return sums.entries.map((e) => (e.key, e.value)).toList()..sort((a, b) => b.$2.compareTo(a.$2));
  }

  pw.Widget text(String s, {double size = 9.5, PdfColor color = ink, bool strong = false, pw.TextAlign? align}) => pw.Text(
    fix(s),
    textAlign: align,
    style: pw.TextStyle(font: strong ? bold : regular, fontSize: size, color: color),
  );

  pw.Widget totalBox(String label, String value, PdfColor color) => pw.Expanded(
    child: pw.Container(
      padding: const pw.EdgeInsets.symmetric(vertical: 10, horizontal: 12),
      decoration: pw.BoxDecoration(color: const PdfColor.fromInt(0xFFF4F5F8), borderRadius: pw.BorderRadius.circular(10)),
      child: pw.Column(
        crossAxisAlignment: pw.CrossAxisAlignment.start,
        children: [
          text(label, color: grey, size: 9),
          pw.SizedBox(height: 3),
          text(value, color: color, size: 14, strong: true),
        ],
      ),
    ),
  );

  pw.Widget catTable(String title, List<(String, int)> rows, int total, PdfColor color) {
    if (rows.isEmpty) return pw.SizedBox();
    final top = rows.first.$2; // bars against the biggest
    return pw.Column(
      crossAxisAlignment: pw.CrossAxisAlignment.start,
      children: [
        pw.SizedBox(height: 16),
        text(title, size: 12, strong: true),
        pw.SizedBox(height: 6),
        for (final (name, v) in rows)
          pw.Container(
            padding: const pw.EdgeInsets.symmetric(vertical: 4),
            decoration: const pw.BoxDecoration(
              border: pw.Border(bottom: pw.BorderSide(color: line, width: 0.6)),
            ),
            child: pw.Row(
              children: [
                pw.SizedBox(width: 34, child: text('${total == 0 ? 0 : (v * 100 / total).round()}%', color: grey)),
                pw.Expanded(child: text(name)),
                pw.Container(
                  width: 90,
                  height: 5,
                  alignment: pw.Alignment.centerLeft,
                  child: pw.Container(width: top <= 0 ? 0 : 90 * v / top, height: 5, color: color),
                ),
                pw.SizedBox(width: 90, child: text(m(v, base), align: pw.TextAlign.right)),
              ],
            ),
          ),
      ],
    );
  }

  final dayF = DateFormat('dd.MM.yyyy');
  final doc = pw.Document(title: 'PFinance · $period', author: 'PFinance');
  doc.addPage(
    pw.MultiPage(
      pageFormat: PdfPageFormat.a4,
      margin: const pw.EdgeInsets.fromLTRB(36, 36, 36, 40),
      footer: (c) => pw.Row(
        mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
        children: [
          text('PFinance · ${tr('створено {0}', [DateFormat('dd.MM.yyyy HH:mm').format(DateTime.now())])}', color: grey, size: 8),
          text('${c.pageNumber} / ${c.pagesCount}', color: grey, size: 8),
        ],
      ),
      build: (c) => [
        text(tr('Звіт PFinance'), size: 20, strong: true, color: accent),
        pw.SizedBox(height: 2),
        text(period, size: 11, color: grey),
        pw.SizedBox(height: 14),
        pw.Row(
          children: [
            totalBox(tr('Дохід'), m(tot.income, base), green),
            pw.SizedBox(width: 8),
            totalBox(tr('Витрати'), m(tot.expense, base), red),
            pw.SizedBox(width: 8),
            totalBox(tr('Разом'), m(tot.income - tot.expense, base, sign: true), ink),
          ],
        ),
        if (transfers != 0) ...[
          pw.SizedBox(height: 6),
          text(tr('Переказ: {0}', [m(transfers, base)]), color: grey, size: 9),
        ],
        catTable(tr('Витрати за категоріями'), byCat(TxType.expense), tot.expense, red),
        catTable(tr('Доходи за категоріями'), byCat(TxType.income), tot.income, green),
        pw.SizedBox(height: 18),
        text(tr('Записи ({0})', [list.length]), size: 12, strong: true),
        pw.SizedBox(height: 6),
        pw.TableHelper.fromTextArray(
          border: null,
          headerDecoration: const pw.BoxDecoration(color: PdfColor.fromInt(0xFFF4F5F8)),
          rowDecoration: const pw.BoxDecoration(
            border: pw.Border(bottom: pw.BorderSide(color: line, width: 0.6)),
          ),
          headerStyle: pw.TextStyle(font: bold, fontSize: 8.5, color: grey),
          cellStyle: pw.TextStyle(font: regular, fontSize: 8.5, color: ink),
          cellPadding: const pw.EdgeInsets.symmetric(horizontal: 4, vertical: 4),
          columnWidths: const {
            0: pw.FixedColumnWidth(58),
            1: pw.FlexColumnWidth(2),
            2: pw.FlexColumnWidth(2.4),
            3: pw.FlexColumnWidth(3),
            4: pw.FixedColumnWidth(78),
          },
          cellAlignments: const {4: pw.Alignment.centerRight},
          headerAlignments: const {
            0: pw.Alignment.centerLeft,
            1: pw.Alignment.centerLeft,
            2: pw.Alignment.centerLeft,
            3: pw.Alignment.centerLeft,
            4: pw.Alignment.centerRight,
          },
          headers: [tr('Дата'), tr('Рахунок'), tr('Категорія'), tr('Нотатка'), tr('Сума')],
          data: [
            for (final t in list)
              [
                dayF.format(t.date),
                fix(
                  t.type == TxType.transfer
                      ? '${store.account(t.accountId)?.name ?? ''} → ${store.account(t.toAccountId)?.name ?? ''}'
                      : store.account(t.accountId)?.name ?? '',
                ),
                fix(t.type == TxType.transfer ? tr('Переказ') : _catName(store, t)),
                fix([t.note, t.partNote].where((s) => s.isNotEmpty).join(' · ')),
                m(t.type == TxType.expense ? -t.amount : t.amount, store.currencyOf(t)),
              ],
          ],
        ),
      ],
    ),
  );
  return doc.save();
}

enum ExportFormat { excel, csv, pdf }

/// Export: pick the format (Excel for the PF dashboard, CSV for any
/// spreadsheet, a PDF report), then — unless [txns] is given (the records a
/// filter or the search picked, described by [title]) — the period, as MM's
/// «Надісл. Ексель». [month] is the accounting month on screen.
Future<void> exportRecords(BuildContext context, {DateTime? month, List<Txn>? txns, String? title}) async {
  final store = StoreScope.read(context);
  final messenger = ScaffoldMessenger.of(context);
  final format = await chooseOption<ExportFormat?>(
    context,
    tr('Експорт'),
    {ExportFormat.excel: 'Excel', ExportFormat.csv: 'CSV', ExportFormat.pdf: tr('PDF - звіт')},
    null,
    note: txns == null ? null : tr('Лише відібрані записи: {0}', [txns.length]),
  );
  if (format == null || !context.mounted) return;

  ({DateTime start, DateTime end})? r;
  var list = txns;
  var period = title ?? '';
  if (list == null) {
    final m = month ?? store.periodOf(DateTime.now());
    final cur = store.periodRange(m);
    final prev = store.periodRange(DateTime(m.year, m.month - 1));
    ({DateTime start, DateTime end}) year(int y) => store.yearRange(y);
    final df = DateFormat('d.M.yyyy');
    String span(({DateTime start, DateTime end}) r) {
      final last = r.end.subtract(const Duration(days: 1));
      return '${df.format(r.start)} ~ ${last.day}.${last.month}.';
    }

    final options = <(String, ({DateTime start, DateTime end})?)>[
      (tr('Місяць ({0})', [span(cur)]), cur),
      (tr('Мин. місяць ({0})', [span(prev)]), prev),
      (tr('Рік ({0})', [span(year(m.year))]), year(m.year)),
      (tr('Мин. рік ({0})', [span(year(m.year - 1))]), year(m.year - 1)),
      (tr('Все'), null),
    ];
    final picked = await chooseOption<int>(context, tr('Період'), {for (final (i, o) in options.indexed) i: o.$1}, -1);
    if (picked == null) return;
    r = options[picked].$2;
    list = store.txns.where((t) => r == null || (!t.date.isBefore(r.start) && t.date.isBefore(r.end))).toList();
    final pf = DateFormat('dd.MM.yyyy');
    period = r == null ? tr('Усі записи') : '${pf.format(r.start)} – ${pf.format(r.end.subtract(const Duration(days: 1)))}';
  }
  try {
    final f = DateFormat('yyyy-MM-dd');
    final name = txns != null
        ? 'PF-selected-${f.format(DateTime.now())}'
        : r == null
        ? 'PF-export-all-${f.format(DateTime.now())}'
        : 'PF-export-${f.format(r.start)}_${f.format(r.end.subtract(const Duration(days: 1)))}';
    switch (format) {
      case ExportFormat.excel:
        await FileSaver.instance.saveFile(
          name: name,
          bytes: buildPfWorkbook(store, txns: list),
          fileExtension: 'xlsx',
          mimeType: MimeType.microsoftExcel,
        );
        messenger.showSnackBar(SnackBar(content: Text(tr('Excel збережено: {0} записів. Імпортуй його в PF кнопкою імпорту.', [list.length]))));
      case ExportFormat.csv:
        await FileSaver.instance.saveFile(name: name, bytes: buildCsv(store, list), fileExtension: 'csv', mimeType: MimeType.csv);
        messenger.showSnackBar(SnackBar(content: Text(tr('CSV збережено: {0} записів.', [list.length]))));
      case ExportFormat.pdf:
        final bytes = await buildPdfReport(store, list, period: period);
        await FileSaver.instance.saveFile(name: name, bytes: bytes, fileExtension: 'pdf', mimeType: MimeType.pdf);
        messenger.showSnackBar(SnackBar(content: Text(tr('PDF-звіт збережено: {0} записів.', [list.length]))));
    }
  } catch (e) {
    messenger.showSnackBar(SnackBar(content: Text(tr('Не вдалося створити файл: {0}', [e]))));
  }
}
