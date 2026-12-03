import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..');
const logoPath = path.join(rootDir, 'frontend', 'src', 'assets', 'brand', 'corex-logo.png');
const logoBuffer = fs.existsSync(logoPath)
  ? await sharp(logoPath).resize({ width: 320 }).png({ compressionLevel: 9 }).toBuffer()
  : null;

// Exact CoreX light-workspace UI tokens from frontend/src/styles/global.css
const T = {
  bg: '#F7F8FC',
  surface: '#FFFFFF',
  ink: '#252830',
  muted: '#68707E',
  border: '#E9EBF1',
  accent: '#FB7359',
  accentSoft: '#FFF0EB',
  accentInk: '#321D17',
  accentEyebrow: '#573029',
  success: '#267652',
  successBg: '#EAF6EF',
  warning: '#895E07',
  warningBg: '#FFF4D8',
  danger: '#BA3742',
  dangerBg: '#FDECEF',
  dark: '#0B0C10',
  gold: '#D5B873',
  sage: '#7CA991'
};

const PAGE = { w: 595.28, h: 841.89, margin: 40 };
const CONTENT_W = PAGE.w - PAGE.margin * 2;
const BOTTOM_LIMIT = PAGE.h - 54;

function badgeColors(tone = 'neutral') {
  if (tone === 'success') return { bg: T.successBg, fg: T.success };
  if (tone === 'warning') return { bg: T.warningBg, fg: T.warning };
  if (tone === 'danger') return { bg: T.dangerBg, fg: T.danger };
  return { bg: T.bg, fg: T.muted };
}

function createBuilder(title, eyebrow, subtitle) {
  const doc = new PDFDocument({
    size: 'A4',
    margin: PAGE.margin,
    bufferPages: true,
    info: { Title: title, Author: 'CoreX · Fit Zone', Creator: 'CoreX Documentation Builder' }
  });

  let y = 0;

  function drawPageChrome(isFirst = false) {
    doc.rect(0, 0, PAGE.w, PAGE.h).fill(T.bg);
    const barH = isFirst ? 108 : 54;
    doc.rect(0, 0, PAGE.w, barH).fill(T.surface);
    doc.moveTo(0, barH).lineTo(PAGE.w, barH).lineWidth(1).strokeColor(T.border).stroke();

    if (logoBuffer) {
      doc.image(logoBuffer, PAGE.margin, isFirst ? 18 : 14, { height: isFirst ? 26 : 20 });
    } else {
      doc.font('Helvetica-Bold').fontSize(16).fillColor(T.ink).text('CoreX', PAGE.margin, 18);
    }

    if (isFirst) {
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(T.muted)
        .text(eyebrow.toUpperCase(), PAGE.margin, 52, { characterSpacing: 1.4 });
      doc.font('Helvetica-Bold').fontSize(20).fillColor(T.ink).text(title, PAGE.margin, 65);
      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor(T.muted)
        .text(subtitle, PAGE.margin, 88, { width: CONTENT_W - 110 });
      drawBadge(PAGE.w - PAGE.margin - 92, 20, 'CoreX · Fit Zone', 'warning', 92);
      y = 124;
    } else {
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor(T.muted)
        .text(title.toUpperCase(), PAGE.margin, 23, {
          width: CONTENT_W,
          align: 'right',
          characterSpacing: 1.1
        });
      y = 70;
    }
  }

  function nextPage() {
    doc.addPage();
    drawPageChrome(false);
  }

  function ensureSpace(needed) {
    if (y + needed > BOTTOM_LIMIT) nextPage();
  }

  function drawBadge(x, by, label, tone = 'neutral', fixedWidth = null) {
    const { bg, fg } = badgeColors(tone);
    doc.font('Helvetica-Bold').fontSize(7.5);
    const w = fixedWidth || Math.min(180, doc.widthOfString(label) + 16);
    doc.roundedRect(x, by, w, 17, 5).fill(bg);
    doc.fillColor(fg).text(label, x, by + 5, { width: w, align: 'center', lineBreak: false });
    return w;
  }

  function statGrid(items) {
    const gap = 10;
    const w = (CONTENT_W - gap * 3) / 4;
    const h = 76;
    ensureSpace(h + 14);
    items.forEach((item, i) => {
      const x = PAGE.margin + i * (w + gap);
      doc.roundedRect(x, y, w, h, 12).fillAndStroke(T.surface, T.border);
      doc.font('Helvetica').fontSize(8).fillColor(T.muted).text(item.label, x + 11, y + 11, {
        width: w - 22
      });
      doc.font('Helvetica-Bold').fontSize(17).fillColor(T.ink).text(item.value, x + 11, y + 26, {
        width: w - 22
      });
      if (item.meter != null) {
        doc.roundedRect(x + 11, y + 51, w - 22, 4, 2).fill(T.bg);
        doc.roundedRect(x + 11, y + 51, ((w - 22) * item.meter) / 100, 4, 2).fill(T.accent);
      }
      doc
        .font('Helvetica')
        .fontSize(7)
        .fillColor(T.muted)
        .text(item.foot, x + 11, y + 59, { width: w - 22 });
    });
    y += h + 16;
  }

  function sectionBanner(kicker, heading) {
    ensureSpace(36);
    doc
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .fillColor(T.accent)
      .text(kicker.toUpperCase(), PAGE.margin, y, { characterSpacing: 1.4 });
    y += 11;
    doc.font('Helvetica-Bold').fontSize(14).fillColor(T.ink).text(heading, PAGE.margin, y);
    y = doc.y + 8;
  }

  function measureCardContent(opts, innerW) {
    let total = 18; // top padding
    if (opts.eyebrow) total += 12;
    if (opts.title) {
      doc.font('Helvetica-Bold').fontSize(12.5);
      total += doc.heightOfString(opts.title, { width: innerW - 95 }) + 8;
    }
    if (opts.lead) {
      doc.font('Helvetica').fontSize(9);
      total += doc.heightOfString(opts.lead, { width: innerW, lineGap: 2.5 }) + 8;
    }
    if (opts.paragraphs) {
      doc.font('Helvetica').fontSize(9);
      for (const p of opts.paragraphs) {
        total += doc.heightOfString(p, { width: innerW, lineGap: 2.5 }) + 6;
      }
    }
    if (opts.bullets) {
      for (const b of opts.bullets) {
        doc.font('Helvetica-Bold').fontSize(8.5);
        const h1 = b.title ? doc.heightOfString(b.title, { width: innerW - 16 }) + 2 : 0;
        doc.font('Helvetica').fontSize(8.5);
        const h2 = doc.heightOfString(b.body, { width: innerW - 16, lineGap: 2 });
        total += h1 + h2 + 7;
      }
    }
    if (opts.steps) {
      for (const s of opts.steps) {
        doc.font('Helvetica-Bold').fontSize(9);
        const h1 = doc.heightOfString(s.title, { width: innerW - 44 });
        doc.font('Helvetica').fontSize(8.3);
        const h2 = doc.heightOfString(s.body, { width: innerW - 44, lineGap: 2 });
        total += Math.max(30, h1 + h2 + 16) + 7;
      }
    }
    if (opts.table) {
      const { rows, widths } = opts.table;
      total += 22; // header
      for (const row of rows) {
        let maxH = 14;
        row.forEach((cell, idx) => {
          doc.font(idx === 0 ? 'Helvetica-Bold' : 'Helvetica').fontSize(8);
          maxH = Math.max(maxH, doc.heightOfString(String(cell), { width: widths[idx] - 12 }));
        });
        total += maxH + 10;
      }
      total += 6;
    }
    if (opts.note) {
      doc.font('Helvetica').fontSize(8);
      total += doc.heightOfString(opts.note, { width: innerW - 18, lineGap: 2 }) + 18;
    }
    return total + 12; // bottom padding
  }

  function card(opts) {
    const pad = 16;
    const innerW = CONTENT_W - pad * 2;
    const estH = measureCardContent(opts, innerW);
    ensureSpace(Math.min(estH, 240));

    // Re-measure on page if jumped; if card fits on a single page, draw full rounded rect
    const cardHeight = measureCardContent(opts, innerW);
    if (y + cardHeight > BOTTOM_LIMIT && cardHeight < BOTTOM_LIMIT - 80) {
      nextPage();
    }

    const startY = y;
    const isFocus = Boolean(opts.focus);
    if (y + cardHeight <= BOTTOM_LIMIT) {
      doc
        .roundedRect(PAGE.margin, startY, CONTENT_W, cardHeight, 14)
        .fillAndStroke(isFocus ? T.accent : T.surface, isFocus ? T.accent : T.border);
    } else {
      // Fallback for oversized cards: split cleanly across pages
      doc
        .roundedRect(PAGE.margin, startY, CONTENT_W, BOTTOM_LIMIT - startY, 14)
        .fillAndStroke(T.surface, T.border);
    }

    let cy = startY + 15;
    const x = PAGE.margin + pad;

    if (opts.badge) {
      doc.font('Helvetica-Bold').fontSize(7.5);
      const bw = Math.min(140, doc.widthOfString(opts.badge) + 16);
      drawBadge(PAGE.margin + CONTENT_W - pad - bw, cy, opts.badge, opts.badgeTone || 'neutral', bw);
    }

    if (opts.eyebrow) {
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor(isFocus ? T.accentEyebrow : T.muted)
        .text(opts.eyebrow.toUpperCase(), x, cy, { characterSpacing: 1.3 });
      cy += 12;
    }

    if (opts.title) {
      doc
        .font('Helvetica-Bold')
        .fontSize(12.5)
        .fillColor(isFocus ? T.accentInk : T.ink)
        .text(opts.title, x, cy, { width: innerW - 95 });
      cy = doc.y + 8;
    }

    if (opts.lead) {
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor(isFocus ? T.accentInk : T.muted)
        .text(opts.lead, x, cy, { width: innerW, lineGap: 2.5 });
      cy = doc.y + 8;
    }

    if (opts.paragraphs) {
      for (const p of opts.paragraphs) {
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor(isFocus ? T.accentInk : T.ink)
          .text(p, x, cy, { width: innerW, lineGap: 2.5 });
        cy = doc.y + 6;
      }
    }

    if (opts.bullets) {
      for (const b of opts.bullets) {
        doc.circle(x + 4, cy + 5, 2.3).fill(isFocus ? T.accentInk : T.accent);
        if (b.title) {
          doc
            .font('Helvetica-Bold')
            .fontSize(8.5)
            .fillColor(isFocus ? T.accentInk : T.ink)
            .text(b.title, x + 13, cy, { width: innerW - 16 });
          cy = doc.y + 2;
        }
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor(isFocus ? T.accentInk : T.muted)
          .text(b.body, x + 13, cy, { width: innerW - 16, lineGap: 2 });
        cy = doc.y + 7;
      }
    }

    if (opts.steps) {
      opts.steps.forEach((s, idx) => {
        doc.font('Helvetica-Bold').fontSize(9);
        const h1 = doc.heightOfString(s.title, { width: innerW - 44 });
        doc.font('Helvetica').fontSize(8.3);
        const h2 = doc.heightOfString(s.body, { width: innerW - 44, lineGap: 2 });
        const boxH = Math.max(30, h1 + h2 + 16);

        doc.roundedRect(x, cy, innerW, boxH, 9).fillAndStroke(T.bg, T.border);
        doc.roundedRect(x + 9, cy + 9, 20, 20, 6).fill(T.accentSoft);
        doc
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .fillColor(T.ink)
          .text(String(idx + 1), x + 9, cy + 14.5, { width: 20, align: 'center' });
        doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor(T.ink)
          .text(s.title, x + 36, cy + 8, { width: innerW - 44 });
        doc
          .font('Helvetica')
          .fontSize(8.3)
          .fillColor(T.muted)
          .text(s.body, x + 36, doc.y + 2, { width: innerW - 44, lineGap: 2 });
        cy += boxH + 7;
      });
    }

    if (opts.table) {
      const { headers, rows, widths } = opts.table;
      doc.roundedRect(x, cy, innerW, 20, 5).fill(T.ink);
      let tx = x;
      headers.forEach((h, i) => {
        doc
          .font('Helvetica-Bold')
          .fontSize(7.5)
          .fillColor('#FFFFFF')
          .text(h, tx + 6, cy + 6, { width: widths[i] - 12, lineBreak: false });
        tx += widths[i];
      });
      cy += 22;

      rows.forEach((row, rIdx) => {
        let maxH = 14;
        row.forEach((cell, i) => {
          doc.font(i === 0 ? 'Helvetica-Bold' : 'Helvetica').fontSize(8);
          maxH = Math.max(maxH, doc.heightOfString(String(cell), { width: widths[i] - 12 }));
        });
        const rowH = maxH + 10;
        doc.rect(x, cy, innerW, rowH).fill(rIdx % 2 === 0 ? T.bg : T.surface);
        doc.moveTo(x, cy + rowH).lineTo(x + innerW, cy + rowH).lineWidth(0.5).strokeColor(T.border).stroke();
        let rx = x;
        row.forEach((cell, i) => {
          doc
            .font(i === 0 ? 'Helvetica-Bold' : 'Helvetica')
            .fontSize(8)
            .fillColor(i === 0 ? T.ink : T.muted)
            .text(String(cell), rx + 6, cy + 5, { width: widths[i] - 12 });
          rx += widths[i];
        });
        cy += rowH;
      });
      cy += 6;
    }

    if (opts.note) {
      doc.font('Helvetica').fontSize(8);
      const nh = doc.heightOfString(opts.note, { width: innerW - 18, lineGap: 2 }) + 14;
      doc.roundedRect(x, cy, innerW, nh, 8).fillAndStroke(T.bg, T.border);
      doc.font('Helvetica').fontSize(8).fillColor(T.muted).text(opts.note, x + 9, cy + 7, {
        width: innerW - 18,
        lineGap: 2
      });
      cy += nh + 4;
    }

    y = startY + cardHeight + 14;
  }

  function swatchGrid(swatches) {
    const gap = 10;
    const cols = 2;
    const w = (CONTENT_W - gap) / cols;
    const h = 62;
    for (let i = 0; i < swatches.length; i += cols) {
      ensureSpace(h + 10);
      for (let c = 0; c < cols && i + c < swatches.length; c++) {
        const s = swatches[i + c];
        const x = PAGE.margin + c * (w + gap);
        doc.roundedRect(x, y, w, h, 11).fillAndStroke(T.surface, T.border);
        // Light + Dark split preview chip
        doc.roundedRect(x + 9, y + 9, 24, 44, 6).fillAndStroke(s.light, T.border);
        doc.roundedRect(x + 36, y + 9, 24, 44, 6).fillAndStroke(s.dark, T.border);
        doc.font('Helvetica-Bold').fontSize(9.5).fillColor(T.ink).text(s.name, x + 69, y + 10, {
          width: w - 78
        });
        doc
          .font('Helvetica')
          .fontSize(7.5)
          .fillColor(T.accent)
          .text(`${s.token}  ·  Light ${s.light}  ·  Dark ${s.dark}`, x + 69, y + 24, {
            width: w - 78
          });
        doc.font('Helvetica').fontSize(7.5).fillColor(T.muted).text(s.role, x + 69, y + 38, {
          width: w - 78
        });
      }
      y += h + 10;
    }
    y += 6;
  }

  function finish(outPaths) {
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(i);
      const savedBottom = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;
      doc.moveTo(PAGE.margin, PAGE.h - 38).lineTo(PAGE.w - PAGE.margin, PAGE.h - 38).lineWidth(0.75).strokeColor(T.border).stroke();
      doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor(T.muted)
        .text('CoreX · Fit Zone — Made for your everyday progress.', PAGE.margin, PAGE.h - 29, {
          lineBreak: false
        });
      const pageLabel = `Page ${i + 1} of ${range.count}`;
      doc.font('Helvetica-Bold').fontSize(7.5);
      const labelWidth = doc.widthOfString(pageLabel);
      doc.fillColor(T.muted).text(pageLabel, PAGE.w - PAGE.margin - labelWidth, PAGE.h - 29, {
        lineBreak: false
      });
      doc.page.margins.bottom = savedBottom;
    }

    return new Promise((resolve, reject) => {
      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('error', reject);
      doc.on('end', () => {
        const buf = Buffer.concat(chunks);
        for (const p of outPaths) {
          fs.mkdirSync(path.dirname(p), { recursive: true });
          fs.writeFileSync(p, buf);
        }
        resolve(buf.length);
      });
      doc.end();
    });
  }

  drawPageChrome(true);
  return { statGrid, sectionBanner, card, swatchGrid, nextPage, finish };
}

async function generateUserGuidePdf() {
  const b = createBuilder(
    'CoreX User Guide',
    'COREX · FIT ZONE DOCUMENTATION',
    'Complete member and administrator guide for workouts, training, meals, AI diet guidance, progress & settings.'
  );

  b.statGrid([
    { label: 'Core sections', value: '5', meter: 100, foot: 'Dashboard, Workouts, Training, Meals, Progress' },
    { label: 'Settings tools', value: '6', foot: 'Profile, Preferences, Reminders, Reports, Community, Support' },
    { label: 'Exercise catalogue', value: '979', foot: 'Searchable English exercises & video demos' },
    { label: 'Privacy model', value: 'Private', foot: 'Owner-scoped records · Opt-in community' }
  ]);

  b.sectionBanner('1. Getting started & access', 'Account onboarding & security flow');
  b.card({
    eyebrow: 'ADMIN-REVIEWED ACCESS',
    title: 'Requesting access, first-time login & recovery',
    badge: '48h OTP',
    badgeTone: 'warning',
    steps: [
      {
        title: 'Landing showcase & Demo mode (/ and /demo)',
        body: 'Explore the hero banner slider, open Watch demo (/demo) for read-only sample exploration, or click Sign In / Request access.'
      },
      {
        title: 'Submit an access request (/register)',
        body: 'Enter Full name (max 80 chars), Username (3–30 letters, numbers, dots or underscores), Email, and data-storage consent. Requests wait in pending status.'
      },
      {
        title: 'One-time sign-in & Set your password (/settings/password)',
        body: 'After administrator approval, sign in with the issued one-time password (valid 48 hours, single sign-in), then set a personal 10–128 character password.'
      },
      {
        title: 'Password recovery (/forgot-password & /reset-password)',
        body: 'When SMTP is configured, Forgot your password? emails a single-use 30-minute reset link that revokes all prior sessions upon reset.'
      }
    ]
  });

  b.card({
    eyebrow: 'BUILT FOR CONSISTENCY',
    title: 'Workspace navigation & top bar controls',
    focus: true,
    lead: 'CoreX keeps the same primary sections across desktop (collapsible 224px/86px sidebar) and mobile (sticky bottom bar).',
    bullets: [
      {
        title: 'Theme switch (Sun / Moon)',
        body: 'Toggle Light and Dark mode anytime; signed-in preference syncs to your account.'
      },
      {
        title: 'Reminder sound & notifications',
        body: 'Click Enable sound in the top bar after reload to unlock Web Audio chimes. Active tabs poll every 5 seconds.'
      },
      {
        title: 'Profile menu',
        body: 'Reach Profile & settings, Reminders, Reports, Help & support, User guide, Design guide, and Sign out.'
      }
    ]
  });

  b.nextPage();
  b.sectionBanner('2. Dashboard, workouts & training', 'Daily overview, sessions, routines & 979 exercises');
  b.card({
    eyebrow: 'DASHBOARD · /',
    title: 'How Dashboard KPIs & charts are calculated',
    badge: 'Completed only',
    badgeTone: 'success',
    bullets: [
      {
        title: 'Workouts this week & Active time',
        body: 'Counts only completed sessions in your saved timezone. Routine templates and planned sessions are excluded.'
      },
      {
        title: 'Calories today & Nutrition macros',
        body: 'Aggregates server-computed meal totals for today against your dailyCalories goal, showing Protein, Carbs, and Fat.'
      },
      {
        title: 'Body weight status badge',
        body: 'Compares your latest two weight logs against your personal targetWeight (Green = closer, Yellow = steady, Red = further).'
      }
    ]
  });

  b.card({
    eyebrow: 'WORKOUTS · /WORKOUTS & TRAINING · /TRAINING',
    title: 'Logging workouts, routines & exercise demonstrations',
    badge: 'Up to 40 exercises',
    badgeTone: 'neutral',
    table: {
      headers: ['Feature', 'Behavior & Rules', 'Key Limits'],
      widths: [115, 250, 118],
      rows: [
        ['Workout log', 'Completed or Planned sessions with date, category, duration & tags.', '0–1,440 min · 8 tags'],
        ['My routines', 'Reusable workout templates; click Log this routine to pre-fill today.', 'Excluded from stats'],
        ['Exercise rows', 'Sets, reps, load (kg/lb), restSeconds, distance (km/mi), minutes & notes.', 'Up to 40 rows/workout'],
        ['Session reminder', 'Schedules local HH:MM notification and optional SMTP email reminder.', 'Defaults new to Planned'],
        ['Training catalogue', 'Filter 979 exercises by muscle group & equipment; watch video clips.', 'Log directly from modal']
      ]
    }
  });

  b.nextPage();
  b.sectionBanner('3. Meals, AI diet guide & progress', 'Nutrition tracking, local Ollama guidance & body metrics');
  b.card({
    eyebrow: 'MEALS & AI NUTRITION · /MEALS & /DIET-GUIDE',
    title: 'Food logging & AI Diet Guide',
    badge: '10 guides / hr',
    badgeTone: 'success',
    bullets: [
      {
        title: 'Meal diary (/meals)',
        body: 'Log Breakfast, Lunch, Dinner, or Snack with up to 40 foods per meal. Enter calories, protein, carbs, and fat from food labels; backend computes meal & daily totals.'
      },
      {
        title: 'AI Diet Guide (/diet-guide)',
        body: 'Enter weight (25–400 kg), height (feet & inches -> 100–250 cm), age (18–100), goal, activity, preference (Mixed, Vegetarian, Vegan), and allergies.'
      },
      {
        title: 'Privacy & offline fallback',
        body: 'Only form inputs are used (no profile ID, email, or history). Uses local Ollama (qwen2.5:1.5b on port 11434) first, with a built-in adult nutrition fallback if offline.'
      }
    ]
  });

  b.card({
    eyebrow: 'PROGRESS TRACKING · /PROGRESS',
    title: 'Measurements, lifts & canonical metric storage',
    badge: '6 metrics',
    badgeTone: 'neutral',
    table: {
      headers: ['Metric', 'Stored', 'Imperial', 'Chart & Notes'],
      widths: [95, 60, 65, 263],
      rows: [
        ['Weight', 'kg', 'lb', '30-day & page trend chart with optional dashed targetWeight line.'],
        ['Waist / Chest / Hips', 'cm', 'in', 'Consistent circumference history; converted cleanly at UI boundaries.'],
        ['Run time', 'min', 'min', 'Compare times over consistent routes or distances.'],
        ['Lift', 'kg', 'lb', 'Requires exercise name; chart includes exercise selector dropdown.']
      ]
    }
  });

  b.nextPage();
  b.sectionBanner('4. Settings, reminders, reports & admin', 'Notifications, exports, optional community & moderation');
  b.card({
    eyebrow: 'SETTINGS · /SETTINGS',
    title: 'Reminders, Reports, Community & Support',
    badge: '6 tabs',
    badgeTone: 'neutral',
    table: {
      headers: ['Tab / Tool', 'Capabilities', 'Rules & Limits'],
      widths: [110, 248, 125],
      rows: [
        ['My profile', 'Upload JPG/PNG/WebP avatar, edit identity, password & delete account.', 'Avatar <= 5 MB · Pass >= 10'],
        ['Preferences & goals', 'Units, Light/Dark theme, IANA timezone, goals & 6 notification flags.', '1–30 workouts · 20k kcal'],
        ['Reminders', 'Recurring weekday schedules (Sun–Sat) in user timezone; email toggle.', '30s worker · 5 retries'],
        ['Reports', 'Export All, Workouts, Nutrition, or Progress in PDF, CSV, or JSON.', 'Up to 10,000 rows/cat'],
        ['Community', 'Opt-in discovery, follow/unfollow, posts & replies (no private fitness data).', 'Discoverable off default'],
        ['Help & support', 'Built-in FAQ & support ticket submission saved + emailed when configured.', 'Max 10 tickets / hour']
      ]
    }
  });

  b.card({
    eyebrow: 'ADMINISTRATION · /ADMIN & /ADMIN/MEMBERS/:ID',
    title: 'Administrator panel & member workspace',
    badge: 'Admin role',
    badgeTone: 'warning',
    bullets: [
      {
        title: 'Member lifecycle & permissions',
        body: 'Approve or reject pending requests, add new members, suspend/restore access, reissue 48-hour one-time passwords, toggle Reports/Community permissions, or delete accounts.'
      },
      {
        title: 'Member workspace (/admin/members/:id/:section)',
        body: 'Inspect and manage a member’s Workouts, Meals, Progress, Reminders, Preferences, and Reports inside the shared workspace shell.'
      },
      {
        title: 'Moderation & exercise editor',
        body: 'Resolve or delete support tickets, moderate community posts/replies, and add, edit, or delete exercises in the Training catalogue.'
      }
    ],
    note: 'Security baseline: Salted Node scrypt passwords, HTTP-only SameSite=Lax cookies, X-CSRF-Token + Origin checks, Zod validation, and userId-scoped queries.'
  });

  return b.finish([
    path.join(rootDir, 'docs', 'CoreX-User-Guide.pdf')
  ]);
}

async function generateDesignGuidePdf() {
  const b = createBuilder(
    'CoreX Design Guide',
    'COREX DESIGN SYSTEM SPECIFICATION',
    'Brand identity, Light & Dark CSS tokens, DM Sans typography, components, Recharts specs & responsive rules.'
  );

  b.statGrid([
    { label: 'Brand accent', value: '#FB7359', meter: 100, foot: 'Coral · paired with #321D17 button ink' },
    { label: 'Typeface', value: 'DM Sans', foot: 'Weights 400, 500, 600, 700 (local)' },
    { label: 'Card radius', value: '22px', foot: 'Token --radius across cards & dialogs' },
    { label: 'Theme modes', value: '2 Modes', foot: 'Light (:root) & Dark ([data-theme="dark"])' }
  ]);

  b.sectionBanner('1. Color tokens & semantics', 'CSS custom properties across Light & Dark mode');
  b.swatchGrid([
    { name: 'Background', token: '--bg', light: '#F7F8FC', dark: '#13171D', role: 'Page canvas & subtle inset fills' },
    { name: 'Surface', token: '--surface', light: '#FFFFFF', dark: '#1D232C', role: 'Cards, sidebar, topbar, modals' },
    { name: 'Primary Ink', token: '--ink', light: '#252830', dark: '#EFF1F5', role: 'Headings & primary body text' },
    { name: 'Muted Ink', token: '--muted', light: '#68707E', dark: '#AAB3C0', role: 'Eyebrows, captions & hints' },
    { name: 'Border', token: '--border', light: '#E9EBF1', dark: '#323A45', role: '1px strokes & table dividers' },
    { name: 'Brand Coral', token: '--accent', light: '#FB7359', dark: '#FB7359', role: 'Primary CTA, meters & charts' },
    { name: 'Coral Soft', token: '--accent-soft', light: '#FFF0EB', dark: '#3B2825', role: 'Active nav pills & initials avatar' },
    { name: 'Success', token: '--success', light: '#267652', dark: '#86D3A8', role: 'Completed & toward-target' },
    { name: 'Warning', token: '--warning', light: '#895E07', dark: '#F0CC73', role: 'Planned, steady & edit actions' },
    { name: 'Danger', token: '--danger', light: '#BA3742', dark: '#FFA0A9', role: 'Delete, errors & further' }
  ]);

  b.card({
    eyebrow: 'PUBLIC GLASSMORPHISM & CHARTS',
    title: 'Landing, Demo & Data Visualization Colors',
    badge: 'Accessible pairs',
    badgeTone: 'success',
    bullets: [
      {
        title: 'Landing & Demo dark surfaces',
        body: 'Hero base #0A090C, Demo #0B0C10 / #14171F, glass card rgba(14,14,19,0.68) with blur(24px), highlight #FF8552, gradient #FB7359 -> #F25939.'
      },
      {
        title: 'Macro indicator lines (.macro-row)',
        body: 'Protein: #FB7359 (var(--accent)) · Carbs: #D5B873 (warm gold) · Fat: #7CA991 (sage green).'
      },
      {
        title: 'Status labels rule',
        body: 'Green, Yellow, and Red states always include text labels (Completed, Planned, Closer to target, Holding steady, Further) for accessibility.'
      }
    ]
  });

  b.nextPage();
  b.sectionBanner('2. Brand & typography', 'Wordmark geometry, DM Sans scale & Focus Card');
  b.card({
    eyebrow: 'TYPOGRAPHY · @FONTSOURCE/DM-SANS',
    title: 'Type Scale & Tracking Specification',
    badge: '400–700',
    badgeTone: 'neutral',
    table: {
      headers: ['Element / Class', 'Size · Weight · Line Height · Tracking', 'Usage'],
      widths: [120, 210, 153],
      rows: [
        ['.hero-heading', 'clamp(2.45rem, 6.2vw, 4.75rem) · 700 · 1.06 · -0.035em', 'Landing hero display'],
        ['h1 (PageTitle)', '34px (28px mobile) · 600 · 1.2 · -1.2px', 'Primary page header'],
        ['.stat-value', '34px (29px mobile) · 600 · -1.5px', 'KPI dashboard figures'],
        ['h2 (Section)', '20px · 600 · 1.3 · -0.45px', 'Card & modal titles'],
        ['h3 (Subheading)', '16px · 600 · 1.4', 'Empty states, posts, alerts'],
        ['p (Body copy)', '14px–16px · 400 · 1.65', 'Prose & descriptions'],
        ['.eyebrow', '10px (9px in cards) · 700 · 1.8px uppercase', 'Contextual section kicker']
      ]
    }
  });

  b.card({
    eyebrow: 'BRAND COMPONENT · BRAND.JSX',
    title: 'Full wordmark, compact orbit mark & dark inversion',
    bullets: [
      {
        title: 'Full wordmark (compact=false)',
        body: 'SVG viewBox="77 39 1892 521", desktop width 154px (138px hero, 124px demo).'
      },
      {
        title: 'Collapsed sidebar mark (compact=true)',
        body: 'SVG viewBox="1428 40 540 502", width 42px, angled polygon clipPath isolating the orbiting X.'
      },
      {
        title: 'Dark surfaces',
        body: 'Inverted cleanly via CSS filter: brightness(0) invert(1).'
      }
    ]
  });

  b.card({
    eyebrow: 'HIGHLIGHT CALLOUT · .FOCUS-CARD',
    title: 'Make time for yourself.',
    focus: true,
    lead: 'Coral #FB7359 surface with #321D17 primary ink, #573029 eyebrow, concentric white orbital rings (.focus-art), and .button.dark CTA.'
  });

  b.nextPage();
  b.sectionBanner('3. Components, charts & responsive system', 'UI primitives, Recharts & breakpoints');
  b.card({
    eyebrow: 'CORE COMPONENTS & RECHARTS',
    title: 'Interactive primitives & chart specifications',
    table: {
      headers: ['Component', 'Tokens & Geometry', 'Accessibility & Behavior'],
      widths: [110, 195, 178],
      rows: [
        ['Button', '5 tones (primary, quiet, dark, success, danger), 44px height, 11px radius.', 'busy state label "Please wait…"; -1px hover lift.'],
        ['Field / Select', '9px radius, 44px height, 1px --border; 16px text on <=680px mobile.', 'useId() labels, aria-describedby hints, Eye/EyeOff toggle.'],
        ['Modal / Confirm', '520px (720px .wide), 22px radius, sticky header, #171B2B70 blur.', 'Native <dialog> showModal(), Escape & backdrop close.'],
        ['Toast & ThemeSwitch', 'Bottom-right stack (4px left border); 54x44px animated sun/moon pill.', 'role="switch" aria-checked; saves theme to account.'],
        ['ActivityChart', 'Recharts BarChart, barSize 30, radius [7,7,0,0], #FB7359 fill.', 'Integer Y-axis, dashed grid, isAnimationActive={false}.'],
        ['TrendChart', 'Recharts AreaChart, 3px coral stroke, 20%->0% gradient, #278563 Goal.', 'Dots when < 12 entries; connectNulls={false}.']
      ]
    }
  });

  b.card({
    eyebrow: 'SHELL & BREAKPOINTS · GLOBAL.CSS',
    title: 'Layout metrics & responsive rules',
    badge: '1520px max',
    badgeTone: 'neutral',
    table: {
      headers: ['Breakpoint', 'Target', 'Key Adaptations'],
      widths: [95, 115, 273],
      rows: [
        ['>= 1600px', 'Wide desktop', 'Topbar padding 60px; main-content top padding 45px.'],
        ['<= 1150px', 'Compact desktop', 'Sidebar narrows 224px -> 190px; dashboard-columns 1.25fr 1fr.'],
        ['<= 900px', 'Tablet', 'Stat grid 2x2; columns & record-grid stack to 1 col; settings nav scrolls.'],
        ['<= 768px', 'Hero / Demo tablet', 'Banner focal points adjust; auth-glass-card form-grid stacks.'],
        ['<= 680px', 'Mobile workspace', 'Sidebar hidden; fixed 78px bottom mobile-nav (5 tabs, 6 admin); 16px inputs.'],
        ['<= 480px', 'Small mobile', 'Hero heading 2.05rem; full-width stacked CTA buttons.']
      ]
    },
    note: 'Accessibility: Skip-to-content link, 3px #E75C42 :focus-visible outline, native <dialog> focus trapping, and @media (prefers-reduced-motion: reduce) disabling motion.'
  });

  return b.finish([
    path.join(rootDir, 'docs', 'CoreX-Design-Guide.pdf')
  ]);
}

const [userBytes, designBytes] = await Promise.all([generateUserGuidePdf(), generateDesignGuidePdf()]);
console.log(`Generated CoreX-User-Guide.pdf (${userBytes} bytes) and CoreX-Design-Guide.pdf (${designBytes} bytes).`);
