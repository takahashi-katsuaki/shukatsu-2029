/* =========================================================
   キャリパス29 — PC版専用 本格Excel（.xlsx）生成エンジン
   外部ライブラリ不要・オフライン動作・日本語UTF-8完全対応（複数シート）
   Microsoft Excel / Googleスプレッドシート / Apple Numbers 対応
   ========================================================= */
(function (global) {
  'use strict';

  // Standard IEEE 802.3 CRC32 table for ZIP archive
  const CRC_TABLE = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    CRC_TABLE[i] = c >>> 0;
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function xmlEsc(val) {
    return String(val == null ? '' : val)
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function colLetters(colIdx0) {
    let n = colIdx0 + 1;
    let s = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function sanitizeSheetName(name, fallback) {
    const cleaned = String(name || fallback || 'Sheet')
      .replace(/[\\/*?:[\]]/g, ' ')
      .trim()
      .slice(0, 31);
    return cleaned || fallback || 'Sheet';
  }

  function buildWorksheetXml(sheet) {
    const rows = sheet.rows || [];
    const widths = sheet.colWidths || [];
    const headerRows = new Set(sheet.headerRows || [0]);

    let colsXml = '';
    if (widths.length) {
      colsXml = '<cols>' + widths.map((w, idx) =>
        `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`
      ).join('') + '</cols>';
    }

    const rowsXml = rows.map((row, rIdx) => {
      const isHeader = headerRows.has(rIdx);
      const isSection = sheet.sectionRows && sheet.sectionRows.includes(rIdx);
      const styleId = isHeader ? 1 : isSection ? 2 : 3;
      const cellsXml = (row || []).map((val, cIdx) => {
        const ref = `${colLetters(cIdx)}${rIdx + 1}`;
        if (typeof val === 'number' && Number.isFinite(val)) {
          return `<c r="${ref}" s="${styleId}"><v>${val}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t xml:space="preserve">${xmlEsc(val)}</t></is></c>`;
      }).join('');
      const ht = isHeader ? ' ht="24" customHeight="1"' : '';
      return `<row r="${rIdx + 1}"${ht}>${cellsXml}</row>`;
    }).join('');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${colsXml}
  <sheetData>${rowsXml}</sheetData>
</worksheet>`;
  }

  function buildStylesXml() {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="11"/><name val="Yu Gothic UI"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Yu Gothic UI"/></font>
    <font><b/><sz val="12"/><color rgb="FF0F172A"/><name val="Yu Gothic UI"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1565D8"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEFF6FF"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
  </cellXfs>
</styleSheet>`;
  }

  function createZipUint8Array(entries) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    entries.forEach((entry) => {
      const nameBytes = encoder.encode(entry.name);
      const dataBytes = typeof entry.content === 'string' ? encoder.encode(entry.content) : entry.content;
      const crc = crc32(dataBytes);
      const len = dataBytes.length;

      // Local File Header (30 bytes + name)
      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true); // version needed
      lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lv.setUint16(8, 0, true); // compression: store
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, len, true);
      lv.setUint32(22, len, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      localParts.push(lh, dataBytes);

      // Central Directory Header (46 bytes + name)
      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, len, true);
      cv.setUint32(24, len, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);

      centralParts.push(ch);
      offset += lh.length + len;
    });

    const cdStart = offset;
    let cdSize = 0;
    centralParts.forEach((p) => { cdSize += p.length; });

    // End of Central Directory (22 bytes)
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, cdStart, true);
    ev.setUint16(20, 0, true);

    const totalLen = offset + cdSize + eocd.length;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    localParts.forEach((p) => { out.set(p, pos); pos += p.length; });
    centralParts.forEach((p) => { out.set(p, pos); pos += p.length; });
    out.set(eocd, pos);
    return out;
  }

  function buildXlsxBytes(sheets) {
    const safeSheets = sheets.map((s, idx) => ({
      ...s,
      safeName: sanitizeSheetName(s.name, `Sheet${idx + 1}`)
    }));

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${safeSheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('\n  ')}
</Types>`;

    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${safeSheets.map((s, i) => `<sheet name="${xmlEsc(s.safeName)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('\n    ')}
  </sheets>
</workbook>`;

    const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${safeSheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('\n  ')}
  <Relationship Id="rId${safeSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    const entries = [
      { name: '[Content_Types].xml', content: contentTypes },
      { name: '_rels/.rels', content: rootRels },
      { name: 'xl/workbook.xml', content: workbookXml },
      { name: 'xl/_rels/workbook.xml.rels', content: wbRels },
      { name: 'xl/styles.xml', content: buildStylesXml() }
    ];

    safeSheets.forEach((s, i) => {
      entries.push({
        name: `xl/worksheets/sheet${i + 1}.xml`,
        content: buildWorksheetXml(s)
      });
    });

    return createZipUint8Array(entries);
  }

  function triggerDownload(bytes, filename) {
    const blob = new Blob([bytes], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function fmtDt(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function downloadCompanyWorkbook(company, events, esList, analysisReports) {
    const safeFile = String(company.name || '企業').replace(/[\\/:*?"<>|]/g, '_');
    const esRows = [
      ['ESタイトル', 'ステータス', '締切日時', '設問', '文字数上限', '現在文字数', '回答本文', 'ESメモ']
    ];
    (esList || []).forEach((es) => {
      (es.questions || []).forEach((q) => {
        esRows.push([
          es.title || '',
          es.status || '下書き',
          fmtDt(es.deadline),
          q.prompt || '',
          Number(q.limit || 400),
          (q.answer || '').length,
          q.answer || '',
          es.memo || ''
        ]);
      });
    });
    if (esRows.length === 1) {
      esRows.push(['（未登録）', '下書き', '', '学生時代に力を入れたことを教えてください', 400, 0, '', '']);
    }

    const evRows = [
      ['企業基本情報', '内容'],
      ['企業名', company.name || ''],
      ['業界', company.industry || ''],
      ['志望度', company.priority || ''],
      ['選考ステータス', company.stage || ''],
      ['採用ページURL', company.url || ''],
      ['マイページURL', company.mypageUrl || ''],
      ['説明会・インターンURL', company.eventUrl || ''],
      ['マイページID', company.mypageId || ''],
      ['企業研究メモ', company.memo || ''],
      ['', ''],
      ['ルート区分', '種別', '説明会・締切タイトル', '締切・開催日時', '提出状況', '場所・方法', '入手ルート', 'イベント・応募URL', 'メモ・合言葉']
    ];
    (events || []).forEach((ev) => {
      evRows.push([
        ev.isSecretRoute ? '🕵️ 裏ルート' : '通常',
        ev.type || '',
        ev.title || '',
        fmtDt(ev.dateTime),
        ev.done ? '提出済' : '未提出',
        ev.location || '',
        ev.routeSource || (ev.isSecretRoute ? '手入力・URL貼付' : '公式'),
        ev.url || company.url || '',
        ev.note || ''
      ]);
    });

    const analysisRows = [
      ['作成日時', 'カテゴリ', 'タイトル', '自己分析・生成文章']
    ];
    (analysisReports || []).forEach((r) => {
      analysisRows.push([fmtDt(r.time), r.category || '自己分析', r.title || '', r.text || '']);
    });
    if (analysisRows.length === 1) {
      analysisRows.push([fmtDt(new Date().toISOString()), '企業メモ', company.name || '', company.memo || '（中央タブの「🔮 自己分析」から文章を作成するとここにも入ります）']);
    }

    const bytes = buildXlsxBytes([
      {
        name: 'ES設問・回答管理',
        headerRows: [0],
        colWidths: [26, 12, 18, 34, 12, 12, 56, 28],
        rows: esRows
      },
      {
        name: '企業情報・締切一覧',
        headerRows: [0, 11],
        sectionRows: [1],
        colWidths: [14, 20, 34, 18, 12, 20, 18, 38, 30],
        rows: evRows
      },
      {
        name: '自己分析・メモ',
        headerRows: [0],
        colWidths: [18, 16, 28, 64],
        rows: analysisRows
      }
    ]);
    triggerDownload(bytes, `${safeFile}_29卒ES管理.xlsx`);
    return `${safeFile}_29卒ES管理.xlsx`;
  }

  function downloadAllCompaniesWorkbook(state) {
    const companyMap = {};
    (state.companies || []).forEach((c) => { companyMap[c.id] = c; });

    const cmpRows = [
      ['企業名', '業界', '志望度', '選考状況', '採用ページURL', 'マイページID', '企業メモ']
    ];
    (state.companies || []).forEach((c) => {
      cmpRows.push([c.name, c.industry, c.priority, c.stage, c.url || '', c.mypageId || '', c.memo || '']);
    });

    const evRows = [
      ['企業名', 'ルート区分', '種別', 'タイトル', '締切・開催日時', '状態', '入手ルート', 'イベント・応募URL', '場所', 'メモ・合言葉']
    ];
    [...(state.events || [])]
      .sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime))
      .forEach((ev) => {
        const c = companyMap[ev.companyId] || {};
        evRows.push([
          c.name || '',
          ev.isSecretRoute ? '🕵️ 裏ルート' : '通常',
          ev.type,
          ev.title,
          fmtDt(ev.dateTime),
          ev.done ? '提出済' : '未提出',
          ev.routeSource || (ev.isSecretRoute ? '手入力・URL貼付' : '公式'),
          ev.url || c.url || '',
          ev.location || '',
          ev.note || ''
        ]);
      });

    const esRows = [
      ['企業名', 'ESタイトル', 'ステータス', '設問', '上限', '文字数', '回答本文', 'メモ']
    ];
    (state.esList || []).forEach((es) => {
      const c = companyMap[es.companyId] || {};
      (es.questions || []).forEach((q) => {
        esRows.push([c.name || '', es.title, es.status, q.prompt, Number(q.limit || 400), (q.answer || '').length, q.answer || '', es.memo || '']);
      });
    });

    const bytes = buildXlsxBytes([
      { name: '全企業ES一覧', headerRows: [0], colWidths: [22, 26, 12, 34, 10, 10, 56, 26], rows: esRows },
      { name: '全企業締切一覧', headerRows: [0], colWidths: [22, 14, 18, 34, 18, 10, 18, 38, 20, 28], rows: evRows },
      { name: '志望企業フォルダ', headerRows: [0], colWidths: [24, 16, 10, 18, 36, 18, 42], rows: cmpRows }
    ]);
    const fname = `キャリパス29_全志望企業ES管理_${new Date().toISOString().slice(0, 10)}.xlsx`;
    triggerDownload(bytes, fname);
    return fname;
  }

  global.CareerExcel = {
    buildXlsxBytes,
    downloadCompanyWorkbook,
    downloadAllCompaniesWorkbook
  };
})(window);
