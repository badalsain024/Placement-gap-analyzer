const PDFDocument = require('pdfkit');
const { contentToText } = require('./resumeAnalysisService');

function generateResumePdf(resume, content) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'LETTER', margins: { top: 48, bottom: 48, left: 54, right: 54 } });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const accent = resume.template === 'modern' ? '#4f46e5' : '#334155';
    doc.rect(54, 48, 504, 5).fill(accent);
    doc.y = 64;
    const personal = content.personal || {};
    doc.fillColor(accent).fontSize(22).font('Helvetica-Bold').text(personal.fullName || resume.title, { align: 'center' });
    const contacts = [personal.email, personal.phone, personal.location, personal.github, personal.linkedin, personal.portfolio].filter(Boolean);
    if (contacts.length) doc.moveDown(0.35).fillColor('#475569').fontSize(9).font('Helvetica').text(contacts.join('  |  '), { align: 'center' });
    doc.moveDown();

    const addSection = (heading, values) => {
      if (!values.length) return;
      doc.moveDown(0.4).fillColor(accent).fontSize(12).font('Helvetica-Bold').text(heading.toUpperCase());
      const lineY = doc.y + 3;
      doc.moveTo(54, lineY).lineTo(558, lineY).strokeColor(accent).stroke();
      doc.moveDown(0.45).fillColor('#222222').fontSize(10).font('Helvetica');
      values.forEach((value) => doc.text(value, { paragraphGap: 3 }));
    };

    addSection('Professional Summary', content.summary ? [content.summary] : []);
    addSection('Technical Skills', content.skills?.length ? [content.skills.join('  ·  ')] : []);
    addSection('Education', (content.education || []).map((item) => [item.degree, item.institution, item.year, item.details].filter(Boolean).join(' — ')));
    addSection('Projects', (content.projects || []).map((item) => [item.name, item.technologies, item.description, item.link].filter(Boolean).join('\n')));
    addSection('Experience', (content.experience || []).map((item) => [item.title, item.company, item.duration, item.description].filter(Boolean).join('\n')));
    addSection('Certifications', (content.certifications || []).map((item) => [item.name, item.issuer, item.year].filter(Boolean).join(' — ')));
    addSection('Achievements', content.achievements || []);
    addSection('Languages', content.languages || []);
    if (!contentToText(content) && resume.rawText) addSection('Extracted Resume Text', [resume.rawText]);
    doc.end();
  });
}

module.exports = { generateResumePdf };
