const test = require('node:test');
const assert = require('node:assert/strict');
const { PDFParse } = require('pdf-parse');
const { extractFileText } = require('../controllers/resumeController');
const { generateResumePdf } = require('../services/resumePdfService');

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  }
  return (value ^ 0xffffffff) >>> 0;
}

function createDocxBuffer() {
  const entries = [
    ['[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>'],
    ['word/document.xml', '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Readable DOCX resume text</w:t></w:r></w:p></w:body></w:document>'],
  ];
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const [name, content] of entries) {
    const filename = Buffer.from(name);
    const data = Buffer.from(content);
    const checksum = crc32(data);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt32LE(checksum, 14);
    header.writeUInt32LE(data.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(filename.length, 26);
    localParts.push(header, filename, data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(filename.length, 28);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, filename);
    offset += header.length + filename.length + data.length;
  }
  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, centralDirectory, end]);
}

function createPdfBuffer() {
  const stream = 'BT /F1 12 Tf 72 720 Td (Readable PDF resume text) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}\nendstream`,
  ];
  let document = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(document, 'ascii'));
    document += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(document, 'ascii');
  document += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => { document += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  document += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Promise.resolve(Buffer.from(document, 'ascii'));
}

test('PDF upload extracts readable text', async () => {
  const buffer = await createPdfBuffer();
  const result = await extractFileText({
    originalname: 'resume.pdf',
    mimetype: 'application/pdf',
    buffer,
  });
  assert.match(result, /Readable PDF resume text/);
});

test('DOCX upload extracts readable text', async () => {
  const result = await extractFileText({
    originalname: 'resume.docx',
    mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    buffer: createDocxBuffer(),
  });
  assert.match(result, /Readable DOCX resume text/);
});

test('resume PDF export generates a readable document from saved sections', async () => {
  const buffer = await generateResumePdf(
    { title: 'Ada Resume', template: 'modern' },
    {
      personal: { fullName: 'Ada Student', email: 'ada@example.test' },
      summary: 'A verified professional summary for a software engineering candidate.',
      skills: ['JavaScript', 'React'],
      education: [{ degree: 'BSc Computer Science', institution: 'Example College', year: '2026' }],
      projects: [{ name: 'Portfolio', description: 'Built and maintained a portfolio website.' }],
    }
  );
  assert.equal(buffer.subarray(0, 5).toString(), '%PDF-');
  const parser = new PDFParse({ data: buffer });
  try {
    const parsed = await parser.getText();
    assert.match(parsed.text, /Ada Student/);
    assert.match(parsed.text, /Portfolio/);
    assert.match(parsed.text, /Example College/);
  } finally {
    await parser.destroy();
  }
});

test('upload parser rejects a file whose extension and content do not match', () => {
  assert.throws(
    () => extractFileText({ originalname: 'resume.pdf', mimetype: 'application/pdf', buffer: Buffer.from('not a PDF') }),
    /not a valid PDF/
  );
});
