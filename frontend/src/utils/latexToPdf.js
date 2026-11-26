/**
 * LaTeX Resume Parser & Direct ATS PDF Generator
 * Converts AI-generated LaTeX resume code (moderncv or article class)
 * into:
 *  1. A structured resume object for live HTML preview
 *  2. A real, selectable-text, ATS-friendly downloadable .pdf file using jsPDF
 */

import { jsPDF } from 'jspdf';

/**
 * Extract balanced brace arguments starting at a given index in string `str`.
 * Returns { args: string[], endIndex: number } for `count` required `{...}` groups.
 */
function extractBraceArgs(str, startIndex, count) {
  const args = [];
  let i = startIndex;
  const len = str.length;

  for (let a = 0; a < count; a++) {
    // Skip whitespace and optional [...] arguments before `{`
    while (i < len && /\s/.test(str[i])) i++;
    while (i < len && str[i] === '[') {
      let depthSq = 1;
      i++;
      while (i < len && depthSq > 0) {
        if (str[i] === '[') depthSq++;
        else if (str[i] === ']') depthSq--;
        i++;
      }
      while (i < len && /\s/.test(str[i])) i++;
    }

    if (i >= len || str[i] !== '{') {
      return null;
    }

    let depth = 1;
    i++; // skip opening '{'
    const argStart = i;
    while (i < len && depth > 0) {
      if (str[i] === '\\') {
        i += 2; // skip escaped char
        continue;
      }
      if (str[i] === '{') depth++;
      else if (str[i] === '}') depth--;
      i++;
    }

    args.push(str.slice(argStart, i - 1));
  }

  return { args, endIndex: i };
}

/**
 * Expand custom \newcommand{\foo}{bar} macros throughout the LaTeX source
 */
function expandCustomMacros(latex) {
  let result = latex;
  const macros = {};

  const cmdRegex = /\\newcommand\*?\s*\{?(\\[a-zA-Z]+)\}?\s*(?:\[\d+\])?\s*\{/g;
  let match;
  while ((match = cmdRegex.exec(latex)) !== null) {
    const macroName = match[1];
    const braceStart = match.index + match[0].length - 1;
    const extracted = extractBraceArgs(latex, braceStart, 1);
    if (extracted && extracted.args[0] !== undefined) {
      macros[macroName] = extracted.args[0];
    }
  }

  // Replace macros (up to 3 passes for nested macros)
  for (let pass = 0; pass < 3; pass++) {
    for (const [macro, val] of Object.entries(macros)) {
      const escapedMacro = macro.replace(/\\/g, '\\\\');
      const regex = new RegExp(`${escapedMacro}(?![a-zA-Z])\\s*(?:\\{\\})?`, 'g');
      result = result.replace(regex, () => val);
    }
  }

  return { expandedLatex: result, macros };
}

/**
 * Strip LaTeX formatting commands and unescape special characters into clean readable text
 */
export function cleanLatexText(raw) {
  if (!raw) return '';
  let text = String(raw);

  // Remove LaTeX comments
  text = text.replace(/(^|[^\\])%.*$/gm, '$1');

  // Convert \href{url}{text} -> text (url) or text
  text = text.replace(/\\href\s*\{([^}]*)\}\s*\{([^}]*)\}/g, (_, url, label) => {
    const cleanLabel = label.trim();
    const cleanUrl = url.replace(/^mailto:|^tel:/i, '').trim();
    if (!cleanLabel || cleanLabel === cleanUrl) return cleanUrl;
    return cleanLabel;
  });

  // Convert \url{...} -> ...
  text = text.replace(/\\url\s*\{([^}]*)\}/g, '$1');

  // Unwrap nested text styling commands repeatedly
  for (let pass = 0; pass < 4; pass++) {
    text = text.replace(
      /\\(?:textbf|textit|emph|underline|textsc|textrm|textsf|texttt|small|footnotesize|scriptsize|large|Large|LARGE|huge|Huge|color\{[^}]*\})\s*\{([^{}]*)\}/g,
      '$1'
    );
  }

  // Replace common LaTeX symbols & spacing
  text = text
    .replace(/\\&/g, '&')
    .replace(/\\%/g, '%')
    .replace(/\\\$/g, '$')
    .replace(/\\#/g, '#')
    .replace(/\\_/g, '_')
    .replace(/\\\{/g, '{')
    .replace(/\\\}/g, '}')
    .replace(/\\textasciitilde\s*\{?\s*\}?/g, '~')
    .replace(/\\textbackslash\s*\{?\s*\}?/g, '\\')
    .replace(/\\(?:hfill|vfill|quad|qquad|smallskip|medskip|bigskip|noindent|centering|raggedright)\b/g, ' ')
    .replace(/\\(?:vspace|hspace)\*?\{[^}]*\}/g, ' ')
    .replace(/\\(?:maketitle|makecvtitle|makecvheader|newpage|clearpage|pagebreak)\b/g, '')
    .replace(/\\\\(?:\[[^\]]*\])?/g, ' ')
    .replace(/---/g, ' — ')
    .replace(/--/g, ' – ')
    .replace(/~/g, ' ');

  // Remove remaining unknown command names like \iconemail, \iconmobile, \faEnvelope, etc., keeping brace contents
  for (let pass = 0; pass < 3; pass++) {
    text = text.replace(/\\[a-zA-Z@]+\*?(?:\[[^\]]*\])?\s*\{([^{}]*)\}/g, '$1');
  }
  text = text.replace(/\\[a-zA-Z@]+\*?(?:\[[^\]]*\])?/g, ' ');

  // Strip stray unescaped braces
  text = text.replace(/[{}]/g, '');

  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Extract bullet items from a LaTeX block (itemize/enumerate or raw \item lines)
 */
function extractBullets(rawBlock) {
  if (!rawBlock) return [];
  const cleanedBlock = rawBlock
    .replace(/\\begin\{(?:itemize|enumerate|compactitem)\}(?:\[[^\]]*\])?/g, '')
    .replace(/\\end\{(?:itemize|enumerate|compactitem)\}/g, '');

  if (!/\\item\b/.test(cleanedBlock)) {
    const single = cleanLatexText(cleanedBlock);
    return single ? [single] : [];
  }

  const parts = cleanedBlock.split(/\\item(?:\s*\[[^\]]*\])?\s*/);
  return parts
    .slice(1)
    .map((p) => cleanLatexText(p))
    .filter(Boolean);
}

/**
 * Parse a raw LaTeX resume string into structured data:
 * {
 *   name,
 *   title,
 *   contacts: string[],
 *   sections: Array<{
 *     title: string,
 *     entries: Array<
 *       | { type: 'cventry', date, title, organization, location, grade, bullets: string[] }
 *       | { type: 'kv', label, value }
 *       | { type: 'bullets', bullets: string[] }
 *       | { type: 'paragraph', text }
 *     >
 *   }>
 * }
 */
export function parseLatexResume(rawLatex, fallbackUser = {}) {
  const { expandedLatex, macros } = expandCustomMacros(rawLatex || '');

  // 1. Extract Name
  let name = '';
  const nameMatch =
    expandedLatex.match(/\\name\s*\{([^}]*)\}\s*\{([^}]*)\}/) ||
    expandedLatex.match(/\\firstname\s*\{([^}]*)\}[\s\S]*?\\familyname\s*\{([^}]*)\}/);
  if (nameMatch) {
    name = `${cleanLatexText(nameMatch[1])} ${cleanLatexText(nameMatch[2])}`.trim();
  }
  if (!name) {
    const authorMatch = expandedLatex.match(/\\author\s*\{([^}]*)\}/);
    if (authorMatch) name = cleanLatexText(authorMatch[1]);
  }
  if (!name) {
    const hugeMatch = expandedLatex.match(/\\(?:Huge|LARGE|Large)\s+\\textbf\s*\{([^}]*)\}/) ||
      expandedLatex.match(/\\textbf\s*\{\s*\\(?:Huge|LARGE|Large)\s+([^}]*)\}/);
    if (hugeMatch) name = cleanLatexText(hugeMatch[1]);
  }
  if (!name) {
    name = fallbackUser?.name || 'Candidate Resume';
  }

  // 2. Extract Title / Headline
  let title = '';
  const titleMatch = expandedLatex.match(/\\title\s*\{([^}]*)\}/);
  if (titleMatch) {
    title = cleanLatexText(titleMatch[1]);
  }

  // 3. Extract Contact Info
  const contactSet = new Set();
  const addContact = (val) => {
    const cleaned = cleanLatexText(val);
    if (cleaned && cleaned.length > 2 && !cleaned.startsWith('[')) {
      contactSet.add(cleaned);
    }
  };

  // Check standard moderncv commands
  const emailCmd = expandedLatex.match(/\\email\s*\{([^}]*)\}/);
  if (emailCmd) addContact(emailCmd[1]);

  const phoneCmd = expandedLatex.match(/\\(?:phone|mobile)\s*(?:\[[^\]]*\])?\s*\{([^}]*)\}/);
  if (phoneCmd) addContact(phoneCmd[1]);

  const addrCmd = expandedLatex.match(/\\address\s*\{([^}]*)\}(?:\s*\{([^}]*)\})?/);
  if (addrCmd) addContact([addrCmd[1], addrCmd[2]].filter(Boolean).join(', '));

  const socialRegex = /\\social\s*\[([^\]]*)\]\s*\{([^}]*)\}/g;
  let sMatch;
  while ((sMatch = socialRegex.exec(expandedLatex)) !== null) {
    const net = sMatch[1].toLowerCase();
    const handle = cleanLatexText(sMatch[2]);
    if (handle) {
      if (net === 'linkedin' && !handle.includes('linkedin.com')) {
        addContact(`linkedin.com/in/${handle}`);
      } else if (net === 'github' && !handle.includes('github.com')) {
        addContact(`github.com/${handle}`);
      } else {
        addContact(handle);
      }
    }
  }

  const homepageCmd = expandedLatex.match(/\\(?:homepage|extrainfo)\s*\{([^}]*)\}/);
  if (homepageCmd) addContact(homepageCmd[1]);

  // Check custom macros like \myemail, \myphone, \myaddress, \mylinkedin, \myportfolio
  for (const [k, v] of Object.entries(macros)) {
    if (/email|phone|mobile|address|linkedin|github|portfolio|website/i.test(k)) {
      addContact(v);
    }
  }

  // Fallback regex for email in document if not yet captured
  if (contactSet.size === 0) {
    const rawEmail = expandedLatex.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (rawEmail) addContact(rawEmail[0]);
    if (fallbackUser?.email) addContact(fallbackUser.email);
  }

  // 4. Extract Document Body
  let body = expandedLatex;
  const docStart = body.indexOf('\\begin{document}');
  const docEnd = body.lastIndexOf('\\end{document}');
  if (docStart !== -1) {
    body = body.slice(docStart + '\\begin{document}'.length, docEnd !== -1 ? docEnd : undefined);
  }

  // Remove header tabular block if it precedes the first \section
  const firstSectionIdx = body.search(/\\section\*?\s*\{/);
  if (firstSectionIdx !== -1) {
    const preSection = body.slice(0, firstSectionIdx);
    // Extract any extra emails/links from preSection
    const preEmail = preSection.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (preEmail) addContact(preEmail[0]);
    body = body.slice(firstSectionIdx);
  }

  // 5. Split by \section{...}
  const sectionRegex = /\\section\*?\s*\{([^}]*)\}/g;
  const sectionPositions = [];
  let secMatch;
  while ((secMatch = sectionRegex.exec(body)) !== null) {
    sectionPositions.push({
      title: cleanLatexText(secMatch[1]),
      startIndex: secMatch.index + secMatch[0].length,
      matchIndex: secMatch.index
    });
  }

  const sections = [];

  if (sectionPositions.length === 0) {
    // Fallback single section if no \section command was used
    const bullets = extractBullets(body);
    sections.push({
      title: 'Resume Content',
      entries: bullets.map((b) => ({ type: 'paragraph', text: b }))
    });
  } else {
    for (let idx = 0; idx < sectionPositions.length; idx++) {
      const current = sectionPositions[idx];
      const next = sectionPositions[idx + 1];
      const rawContent = body.slice(current.startIndex, next ? next.matchIndex : undefined);

      const entries = parseSectionContent(rawContent);
      if (entries.length > 0) {
        sections.push({
          title: current.title,
          entries
        });
      }
    }
  }

  return {
    name,
    title,
    contacts: Array.from(contactSet),
    sections
  };
}

/**
 * Parse the contents of a single LaTeX \section{...} into structured entries
 */
function parseSectionContent(rawContent) {
  const entries = [];
  let cursor = 0;
  const content = rawContent.trim();
  const len = content.length;

  // Token scanner for \cventry, \cvitem, \cvline, \cvdoubleitem, \cvitemwithcomment, \subsection
  const tokenRegex = /\\(cventry|cvitemwithcomment|cvdoubleitem|cvitem|cvline|subsection\*?)\b/g;
  let match;

  while ((match = tokenRegex.exec(content)) !== null) {
    // Process any text before this command
    if (match.index > cursor) {
      const preText = content.slice(cursor, match.index).trim();
      pushFallbackTextOrBullets(preText, entries);
    }

    const cmd = match[1].replace('*', '');
    const argStart = match.index + match[0].length;

    if (cmd === 'cventry') {
      const extracted = extractBraceArgs(content, argStart, 6);
      if (extracted) {
        const [date, roleTitle, org, location, grade, desc] = extracted.args;
        const bullets = extractBullets(desc);
        entries.push({
          type: 'cventry',
          date: cleanLatexText(date),
          title: cleanLatexText(roleTitle),
          organization: cleanLatexText(org),
          location: cleanLatexText(location),
          grade: cleanLatexText(grade),
          bullets
        });
        cursor = extracted.endIndex;
        tokenRegex.lastIndex = cursor;
        continue;
      }
    } else if (cmd === 'cvitem' || cmd === 'cvline') {
      const extracted = extractBraceArgs(content, argStart, 2);
      if (extracted) {
        const [label, val] = extracted.args;
        const cleanLabel = cleanLatexText(label);
        const cleanVal = cleanLatexText(val);
        if (cleanLabel || cleanVal) {
          entries.push({
            type: cleanLabel ? 'kv' : 'paragraph',
            label: cleanLabel,
            value: cleanVal,
            text: cleanVal
          });
        }
        cursor = extracted.endIndex;
        tokenRegex.lastIndex = cursor;
        continue;
      }
    } else if (cmd === 'cvitemwithcomment') {
      const extracted = extractBraceArgs(content, argStart, 3);
      if (extracted) {
        const [label, val, comment] = extracted.args;
        entries.push({
          type: 'kv',
          label: cleanLatexText(label),
          value: [cleanLatexText(val), cleanLatexText(comment)].filter(Boolean).join(' — ')
        });
        cursor = extracted.endIndex;
        tokenRegex.lastIndex = cursor;
        continue;
      }
    } else if (cmd === 'cvdoubleitem') {
      const extracted = extractBraceArgs(content, argStart, 4);
      if (extracted) {
        const [l1, v1, l2, v2] = extracted.args;
        if (cleanLatexText(l1) || cleanLatexText(v1)) {
          entries.push({ type: 'kv', label: cleanLatexText(l1), value: cleanLatexText(v1) });
        }
        if (cleanLatexText(l2) || cleanLatexText(v2)) {
          entries.push({ type: 'kv', label: cleanLatexText(l2), value: cleanLatexText(v2) });
        }
        cursor = extracted.endIndex;
        tokenRegex.lastIndex = cursor;
        continue;
      }
    } else if (cmd === 'subsection') {
      const extracted = extractBraceArgs(content, argStart, 1);
      if (extracted) {
        entries.push({
          type: 'cventry',
          date: '',
          title: cleanLatexText(extracted.args[0]),
          organization: '',
          location: '',
          grade: '',
          bullets: []
        });
        cursor = extracted.endIndex;
        tokenRegex.lastIndex = cursor;
        continue;
      }
    }
  }

  // Remaining content after last command
  if (cursor < len) {
    const tail = content.slice(cursor).trim();
    pushFallbackTextOrBullets(tail, entries);
  }

  return entries;
}

function pushFallbackTextOrBullets(rawChunk, entries) {
  if (!rawChunk) return;
  if (/\\item\b/.test(rawChunk)) {
    const bullets = extractBullets(rawChunk);
    if (bullets.length > 0) {
      entries.push({ type: 'bullets', bullets });
    }
  } else {
    const cleaned = cleanLatexText(rawChunk);
    if (cleaned) {
      entries.push({ type: 'paragraph', text: cleaned });
    }
  }
}

/**
 * Generate and download a real, ATS-friendly PDF from LaTeX resume code
 */
export function downloadResumePdfFromLatex(latexCode, fallbackUser = {}, customFileName = null) {
  const parsed = parseLatexResume(latexCode, fallbackUser);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();   // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 16;
  let y = 18;

  const ensureSpace = (neededHeight = 8) => {
    if (y + neededHeight > bottomLimit) {
      doc.addPage();
      y = 18;
    }
  };

  // ── 1. Candidate Name Header ──
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 17, 26);
  doc.text(parsed.name, pageWidth / 2, y, { align: 'center' });
  y += 6.5;

  // Optional Title
  if (parsed.title) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(82, 88, 232); // Violet Blue accent
    doc.text(parsed.title, pageWidth / 2, y, { align: 'center' });
    y += 5.5;
  }

  // Contact Info Line
  if (parsed.contacts.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(80, 85, 95);
    const contactLine = parsed.contacts.join('  •  ');
    const wrappedContacts = doc.splitTextToSize(contactLine, contentWidth);
    doc.text(wrappedContacts, pageWidth / 2, y, { align: 'center' });
    y += wrappedContacts.length * 4.2 + 2;
  }

  // Top Divider Accent Line
  doc.setDrawColor(104, 112, 255); // #6870FF
  doc.setLineWidth(0.5);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 6;

  // ── 2. Sections ──
  for (const section of parsed.sections) {
    ensureSpace(14);

    // Section Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(65, 70, 200); // Deep Violet Blue
    doc.text(section.title.toUpperCase(), marginX, y);
    y += 1.8;

    // Subtle rule under section heading
    doc.setDrawColor(210, 214, 230);
    doc.setLineWidth(0.25);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 4.8;

    for (const entry of section.entries) {
      if (entry.type === 'cventry') {
        ensureSpace(10);

        // Left: Role/Degree Title + Organization | Right: Date
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(20, 22, 30);

        const headerLeft = [entry.title, entry.organization].filter(Boolean).join(' — ');
        const dateRight = [entry.date, entry.location].filter(Boolean).join(' | ');

        if (dateRight) {
          const dateWidth = doc.getTextWidth(dateRight);
          const maxLeftWidth = contentWidth - dateWidth - 4;
          const leftLines = doc.splitTextToSize(headerLeft || 'Experience', Math.max(60, maxLeftWidth));
          doc.text(leftLines, marginX, y);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9);
          doc.setTextColor(95, 100, 112);
          doc.text(dateRight, pageWidth - marginX, y, { align: 'right' });

          y += leftLines.length * 4.5;
        } else if (headerLeft) {
          const leftLines = doc.splitTextToSize(headerLeft, contentWidth);
          doc.text(leftLines, marginX, y);
          y += leftLines.length * 4.5;
        }

        if (entry.grade) {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(9);
          doc.setTextColor(80, 85, 95);
          doc.text(entry.grade, marginX, y);
          y += 4.2;
        }

        // Bullets inside cventry
        if (entry.bullets && entry.bullets.length > 0) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9.5);
          doc.setTextColor(40, 44, 52);

          for (const b of entry.bullets) {
            const lines = doc.splitTextToSize(b, contentWidth - 5);
            ensureSpace(lines.length * 4.2 + 1);
            doc.text('•', marginX + 1, y);
            doc.text(lines, marginX + 5, y);
            y += lines.length * 4.2 + 0.8;
          }
        }
        y += 2;
      } else if (entry.type === 'kv') {
        doc.setFontSize(9.5);
        const labelText = entry.label ? `${entry.label}: ` : '';
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(25, 28, 36);
        const labelWidth = labelText ? doc.getTextWidth(labelText) : 0;

        if (labelWidth > 0 && labelWidth < 48) {
          const valLines = doc.splitTextToSize(entry.value || '', contentWidth - labelWidth);
          ensureSpace(valLines.length * 4.3 + 1);
          doc.text(labelText, marginX, y);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(45, 50, 60);
          doc.text(valLines, marginX + labelWidth, y);
          y += valLines.length * 4.3 + 1.2;
        } else {
          const combined = `${labelText}${entry.value || ''}`;
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(45, 50, 60);
          const lines = doc.splitTextToSize(combined, contentWidth);
          ensureSpace(lines.length * 4.3 + 1);
          doc.text(lines, marginX, y);
          y += lines.length * 4.3 + 1.2;
        }
      } else if (entry.type === 'bullets') {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(40, 44, 52);
        for (const b of entry.bullets) {
          const lines = doc.splitTextToSize(b, contentWidth - 5);
          ensureSpace(lines.length * 4.2 + 1);
          doc.text('•', marginX + 1, y);
          doc.text(lines, marginX + 5, y);
          y += lines.length * 4.2 + 0.8;
        }
        y += 1.5;
      } else if (entry.type === 'paragraph') {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(40, 44, 52);
        const lines = doc.splitTextToSize(entry.text, contentWidth);
        ensureSpace(lines.length * 4.3 + 1.5);
        doc.text(lines, marginX, y);
        y += lines.length * 4.3 + 1.8;
      }
    }

    y += 2.5;
  }

  const safeName = (customFileName || `${parsed.name.replace(/[^a-zA-Z0-9]+/g, '_')}_Resume.pdf`).replace(/^_+|_+$/g, '');
  doc.save(safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`);
  return parsed;
}
