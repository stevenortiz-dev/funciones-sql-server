(() => {
  'use strict';

  /* =========================================================
     1. Fondo animado negro espacial 3D (#spaceCanvas)
     ========================================================= */
  const canvas = document.getElementById('spaceCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scrollWarp = 0;

  if (canvas && ctx) {
    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars = [];
    let shootingStar = null;
    let nextShootTime = 0;
    const maxDepth = 1200;

    function resetStar(star, randomZ = false) {
      const spreadX = Math.max(width, 900) * 1.15;
      const spreadY = Math.max(height, 700) * 1.15;
      star.x = (Math.random() - 0.5) * spreadX * 2;
      star.y = (Math.random() - 0.5) * spreadY * 2;
      star.z = randomZ ? 40 + Math.random() * (maxDepth - 40) : maxDepth;
      star.prevZ = star.z;
      const tintRoll = Math.random();
      star.color =
        tintRoll > 0.88
          ? '147, 197, 253' // blanco azulado
          : tintRoll > 0.82
            ? '253, 164, 175' // destello carmesí muy tenue
            : '255, 255, 255';
      star.twinklePhase = Math.random() * Math.PI * 2;
      star.twinkleSpeed = 0.015 + Math.random() * 0.025;
      return star;
    }

    function createScene() {
      const area = width * height;
      const starCount = Math.min(340, Math.max(130, Math.floor(area / 5600)));
      stars = Array.from({ length: starCount }, () => resetStar({}, true));
    }

    function resizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createScene();
    }

    function drawFrame(now) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      scrollWarp *= 0.9;
      const baseSpeed = 2.1;
      const speed = baseSpeed + scrollWarp * 2.4;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const focal = Math.min(width, height) * 0.72;

      stars.forEach((s) => {
        s.prevZ = s.z;
        if (!prefersReducedMotion) {
          s.z -= speed;
          s.twinklePhase += s.twinkleSpeed;
          if (s.z <= 12) {
            resetStar(s, false);
          }
        }

        const sx = cx + (s.x / s.z) * focal;
        const sy = cy + (s.y / s.z) * focal;

        if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) {
          if (!prefersReducedMotion) resetStar(s, false);
          return;
        }

        const depthRatio = 1 - s.z / maxDepth;
        const twinkle = 0.72 + 0.28 * Math.sin(s.twinklePhase);
        const opacity = Math.min(1, Math.max(0.08, depthRatio * 1.15 * twinkle));
        const radius = Math.max(0.45, depthRatio * 2.35);

        // Estela de velocidad 3D al acercarse o al hacer scroll
        const px = cx + (s.x / s.prevZ) * focal;
        const py = cy + (s.y / s.prevZ) * focal;
        const trailDist = Math.hypot(sx - px, sy - py);

        if (!prefersReducedMotion && trailDist > 0.6) {
          ctx.strokeStyle = `rgba(${s.color}, ${(opacity * 0.55).toFixed(3)})`;
          ctx.lineWidth = radius * 0.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }

        ctx.fillStyle = `rgba(${s.color}, ${opacity.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!prefersReducedMotion) {
        if (!shootingStar && now > nextShootTime) {
          shootingStar = {
            x: Math.random() * width * 0.75,
            y: Math.random() * height * 0.45,
            vx: 9 + Math.random() * 5,
            vy: 3.5 + Math.random() * 2.5,
            len: 95,
            life: 1,
          };
          nextShootTime = now + 4500 + Math.random() * 6000;
        }

        if (shootingStar) {
          const tailX = shootingStar.x - shootingStar.vx * (shootingStar.len / 12);
          const tailY = shootingStar.y - shootingStar.vy * (shootingStar.len / 12);
          const grad = ctx.createLinearGradient(shootingStar.x, shootingStar.y, tailX, tailY);
          grad.addColorStop(0, `rgba(255, 255, 255, ${shootingStar.life})`);
          grad.addColorStop(0.35, `rgba(10, 132, 255, ${shootingStar.life * 0.65})`);
          grad.addColorStop(1, 'rgba(10, 132, 255, 0)');

          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(shootingStar.x, shootingStar.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();

          shootingStar.x += shootingStar.vx;
          shootingStar.y += shootingStar.vy;
          shootingStar.life -= 0.028;

          if (shootingStar.life <= 0) shootingStar = null;
        }
      }

      if (!prefersReducedMotion) {
        requestAnimationFrame(drawFrame);
      }
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    if (prefersReducedMotion) {
      drawFrame(0);
    } else {
      requestAnimationFrame(drawFrame);
    }
  }

  /* =========================================================
     2. Navegación por teclado y parallax de ventanas
     ========================================================= */
  const slides = Array.from(document.querySelectorAll('main > section.slide'));
  let activeSlideIndex = 0;
  let lastScrollY = window.scrollY;

  function updateSlideMotion() {
    const currentY = window.scrollY;
    const deltaY = Math.abs(currentY - lastScrollY);
    lastScrollY = currentY;
    if (deltaY > 0) {
      scrollWarp = Math.min(10, scrollWarp + deltaY * 0.08);
    }

    const vh = window.innerHeight || 1;
    const mid = currentY + vh * 0.45;
    let found = 0;

    slides.forEach((slide, idx) => {
      if (slide.offsetTop <= mid) found = idx;

      if (!prefersReducedMotion) {
        const rect = slide.getBoundingClientRect();
        const rawP = rect.top / vh;
        const clampedP = Math.max(-1, Math.min(1, rawP));
        const absP = Math.min(1, Math.abs(clampedP));
        slide.style.setProperty('--p', clampedP.toFixed(4));
        slide.style.setProperty('--abs-p', absP.toFixed(4));
      }
    });

    activeSlideIndex = found;
  }

  let motionTicking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (!motionTicking) {
        motionTicking = true;
        requestAnimationFrame(() => {
          updateSlideMotion();
          motionTicking = false;
        });
      }
    },
    { passive: true }
  );
  updateSlideMotion();

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      if (activeSlideIndex < slides.length - 1) {
        e.preventDefault();
        slides[activeSlideIndex + 1].scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      if (activeSlideIndex > 0) {
        e.preventDefault();
        slides[activeSlideIndex - 1].scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    }
  });

  /* =========================================================
     3. Animación cinética de letras + coreografía Apple
     ========================================================= */
  function splitKineticText(rootEl) {
    let charIndex = 0;

    function processNode(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        if (!text.trim()) return document.createTextNode(text);
        const frag = document.createDocumentFragment();
        const tokens = text.split(/(\s+)/);
        tokens.forEach((token) => {
          if (!token) return;
          if (/^\s+$/.test(token)) {
            frag.appendChild(document.createTextNode(' '));
            return;
          }
          const wordSpan = document.createElement('span');
          wordSpan.className = 'k-word';
          for (const ch of token) {
            const charSpan = document.createElement('span');
            charSpan.className = 'k-char';
            charSpan.style.setProperty('--char-i', String(charIndex++));
            charSpan.textContent = ch;
            wordSpan.appendChild(charSpan);
          }
          frag.appendChild(wordSpan);
        });
        return frag;
      }

      if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName === 'BR') return node.cloneNode(false);
        const clone = node.cloneNode(false);
        Array.from(node.childNodes).forEach((child) => clone.appendChild(processNode(child)));
        return clone;
      }

      return node.cloneNode(true);
    }

    const children = Array.from(rootEl.childNodes);
    const newFrag = document.createDocumentFragment();
    children.forEach((child) => newFrag.appendChild(processNode(child)));
    rootEl.replaceChildren(newFrag);
  }

  document
    .querySelectorAll('.hero__title, .section-title, .chapter-title, .summary__title')
    .forEach(splitKineticText);

  const animSelector = [
    '.bento-card',
    '.ios-card',
    '.clause-card',
    '.exec-step',
    '.case-note',
    '.udf-point',
    '.udf-tester',
    '.clock-chip',
    '.sql-table tbody tr',
    '.apple-pill',
  ].join(', ');

  slides.forEach((slide) => {
    const items = slide.querySelectorAll(animSelector);
    items.forEach((el, idx) => {
      el.classList.add('anim-item');
      el.style.setProperty('--stagger', `${Math.min(idx, 8) * 65}ms`);
      el.style.setProperty('--float-delay', `${(idx % 5) * 0.55}s`);
    });

    const reveals = slide.querySelectorAll('.reveal');
    reveals.forEach((el, idx) => {
      if (!el.style.getPropertyValue('--stagger')) {
        el.style.setProperty('--stagger', `${Math.min(idx, 6) * 60}ms`);
      }
    });
  });

  const interactiveCards = document.querySelectorAll(
    '.bento-card, .ios-card, .clause-card, .case-note, .udf-point, .ios-panel, .two-col-panel'
  );
  interactiveCards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  if ('IntersectionObserver' in window) {
    slides[0]?.classList.add('is-inview');
    const slideObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-inview');
          } else {
            entry.target.classList.remove('is-inview');
          }
        });
      },
      { threshold: 0.08 }
    );
    slides.forEach((slide) => slideObserver.observe(slide));
  } else {
    slides.forEach((slide) => slide.classList.add('is-inview'));
  }

  /* =========================================================
     4. Utilidad para resultados y botones de copiado
     ========================================================= */
  function renderResultTiles(container, items) {
    container.replaceChildren();
    items.forEach(({ expr, value }) => {
      const tile = document.createElement('div');
      tile.className = 'result-tile';

      const exprEl = document.createElement('span');
      exprEl.className = 'result-tile__expr';
      exprEl.textContent = expr;

      const valEl = document.createElement('span');
      valEl.className = 'result-tile__val';
      valEl.textContent = value;

      tile.append(exprEl, valEl);
      container.appendChild(tile);
    });
  }

  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetId = btn.getAttribute('data-copy-target');
      const codeEl = document.getElementById(targetId);
      if (!codeEl) return;

      try {
        await navigator.clipboard.writeText(codeEl.textContent.trim());
        const prev = btn.textContent;
        btn.textContent = '¡Copiado!';
        btn.classList.add('is-copied');
        setTimeout(() => {
          btn.textContent = prev;
          btn.classList.remove('is-copied');
        }, 1600);
      } catch {
        btn.textContent = 'Error';
      }
    });
  });

  /* ---------- Laboratorio de Texto ---------- */
  const textInput = document.getElementById('textInput');
  const textReplaceWith = document.getElementById('textReplaceWith');
  const textConcatSuffix = document.getElementById('textConcatSuffix');
  const textLabResults = document.getElementById('textLabResults');
  const resetTextLab = document.getElementById('resetTextLab');

  function updateTextLab() {
    const trimmed = textInput.value.trim();
    const rep = textReplaceWith.value;
    const suffix = textConcatSuffix.value;

    renderResultTiles(textLabResults, [
      { expr: 'UPPER(TRIM(@texto))', value: `'${trimmed.toUpperCase()}'` },
      { expr: 'LOWER(TRIM(@texto))', value: `'${trimmed.toLowerCase()}'` },
      { expr: 'LEFT(TRIM(@texto), 4)', value: `'${trimmed.slice(0, 4)}'` },
      { expr: 'SUBSTRING(TRIM(@texto), 1, 7)', value: `'${trimmed.slice(0, 7)}'` },
      { expr: `REPLACE(TRIM(@texto), 'SQL', '${rep}')`, value: `'${trimmed.replaceAll('SQL', rep)}'` },
      { expr: 'LEN(TRIM(@texto))', value: String(trimmed.length) },
      { expr: `CONCAT(TRIM(@texto), '${suffix}')`, value: `'${trimmed + suffix}'` },
    ]);
  }

  [textInput, textReplaceWith, textConcatSuffix].forEach((el) =>
    el.addEventListener('input', updateTextLab)
  );
  resetTextLab.addEventListener('click', () => {
    textInput.value = '  Base de Datos SQL Server  ';
    textReplaceWith.value = 'T-SQL';
    textConcatSuffix.value = ' · 2026';
    updateTextLab();
  });
  updateTextLab();

  /* ---------- Laboratorio Numérico ---------- */
  const numInput = document.getElementById('numInput');
  const numDecimals = document.getElementById('numDecimals');
  const numPower = document.getElementById('numPower');
  const numLabResults = document.getElementById('numLabResults');

  function updateNumLab() {
    const val = parseFloat(numInput.value);
    const dec = Math.max(0, Math.min(6, parseInt(numDecimals.value || '0', 10)));
    const exp = parseFloat(numPower.value || '2');

    if (Number.isNaN(val)) {
      renderResultTiles(numLabResults, [{ expr: 'Estado', value: 'Ingresa un número válido' }]);
      return;
    }

    const factor = 10 ** dec;
    const rounded = Math.round(val * factor) / factor;
    const sqrtVal = val >= 0 ? Math.sqrt(val).toFixed(4) : 'NULL (Error dominio)';

    renderResultTiles(numLabResults, [
      { expr: `ROUND(${val}, ${dec})`, value: rounded.toFixed(dec) },
      { expr: `CEILING(${val})`, value: String(Math.ceil(val)) },
      { expr: `FLOOR(${val})`, value: String(Math.floor(val)) },
      { expr: `ABS(${val})`, value: String(Math.abs(val)) },
      { expr: `POWER(${val}, ${exp})`, value: Number(Math.pow(val, exp).toFixed(4)).toString() },
      { expr: `SQRT(${val})`, value: String(sqrtVal) },
    ]);
  }

  [numInput, numDecimals, numPower].forEach((el) => el.addEventListener('input', updateNumLab));
  updateNumLab();

  /* ---------- Reloj T-SQL y barra de estado iPhone en vivo ---------- */
  const clockGetdate = document.getElementById('clockGetdate');
  const clockSysdatetime = document.getElementById('clockSysdatetime');
  const clockUtc = document.getElementById('clockUtc');
  const clockTz = document.getElementById('clockTz');
  const iphoneTimeEl = document.querySelector('.iphone-statusbar span:first-child');

  function pad(n, size = 2) {
    return String(n).padStart(size, '0');
  }

  function formatSqlDate(d, msDigits = 3, utc = false) {
    const y = utc ? d.getUTCFullYear() : d.getFullYear();
    const m = pad((utc ? d.getUTCMonth() : d.getMonth()) + 1);
    const day = pad(utc ? d.getUTCDate() : d.getDate());
    const hh = pad(utc ? d.getUTCHours() : d.getHours());
    const mm = pad(utc ? d.getUTCMinutes() : d.getMinutes());
    const ss = pad(utc ? d.getUTCSeconds() : d.getSeconds());
    const ms = pad(utc ? d.getUTCMilliseconds() : d.getMilliseconds(), 3);
    const frac = msDigits === 7 ? `${ms}0000` : ms;
    return `${y}-${m}-${day} ${hh}:${mm}:${ss}.${frac}`;
  }

  function tickClocks() {
    const now = new Date();
    clockGetdate.textContent = formatSqlDate(now, 3, false);
    clockSysdatetime.textContent = formatSqlDate(now, 7, false);
    clockUtc.textContent = formatSqlDate(now, 7, true);

    const saDate = new Date(now.getTime() - 5 * 60 * 60 * 1000);
    clockTz.textContent = `${formatSqlDate(saDate, 3, true)} -05:00`;

    if (iphoneTimeEl) {
      iphoneTimeEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    }
  }

  tickClocks();
  setInterval(tickClocks, 1000);

  /* ---------- Laboratorio de Fechas y Períodos ---------- */
  const dateInput = document.getElementById('dateInput');
  const dateAddDays = document.getElementById('dateAddDays');
  const dateLabResults = document.getElementById('dateLabResults');

  const monthNamesEs = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ];

  function toIsoDate(d) {
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  }

  function updateDateLab() {
    const raw = dateInput.value;
    if (!raw) return;
    const [y, m, d] = raw.split('-').map(Number);
    const base = new Date(Date.UTC(y, m - 1, d));
    const addDays = parseInt(dateAddDays.value || '0', 10);

    const added = new Date(base.getTime());
    added.setUTCDate(added.getUTCDate() + addDays);

    const eomonth = new Date(Date.UTC(y, m, 0));
    const datetruncMonth = new Date(Date.UTC(y, m - 1, 1));
    const quarter = Math.floor((m - 1) / 3) + 1;
    const diffDays = Math.round((added.getTime() - base.getTime()) / (1000 * 60 * 60 * 24));

    renderResultTiles(dateLabResults, [
      { expr: 'YEAR(@fecha) / MONTH(@fecha) / DAY(@fecha)', value: `${y} / ${m} / ${d}` },
      { expr: 'DATEPART(quarter, @fecha)', value: `Trimestre ${quarter}` },
      { expr: 'DATENAME(month, @fecha)', value: monthNamesEs[m - 1] },
      { expr: `DATEADD(day, ${addDays}, @fecha)`, value: toIsoDate(added) },
      { expr: 'DATEDIFF(day, @fecha, @nueva)', value: `${diffDays} días` },
      { expr: 'EOMONTH(@fecha)', value: toIsoDate(eomonth) },
      { expr: 'DATETRUNC(month, @fecha)', value: toIsoDate(datetruncMonth) },
    ]);
  }

  [dateInput, dateAddDays].forEach((el) => el.addEventListener('input', updateDateLab));
  updateDateLab();

  /* ---------- Probador UDF fn_CalcularIGV ---------- */
  const udfMonto = document.getElementById('udfMonto');
  const udfResultado = document.getElementById('udfResultado');

  function updateUdf() {
    const monto = parseFloat(udfMonto.value);
    udfResultado.textContent = Number.isNaN(monto) ? '0.00' : (monto * 0.18).toFixed(2);
  }

  udfMonto.addEventListener('input', updateUdf);
  updateUdf();

  /* ---------- Laboratorio Condicional y NULL ---------- */
  const condStock = document.getElementById('condStock');
  const condTel1 = document.getElementById('condTel1');
  const condTel2 = document.getElementById('condTel2');
  const condLabResults = document.getElementById('condLabResults');

  function updateCondLab() {
    const stock = parseInt(condStock.value || '0', 10);
    const t1 = condTel1.value.trim() === '' ? null : condTel1.value.trim();
    const t2 = condTel2.value.trim() === '' ? null : condTel2.value.trim();

    const caseRes = stock === 0 ? 'Agotado' : stock <= 5 ? 'Stock bajo' : 'Stock óptimo';
    const iifRes = stock > 0 ? 'Disponible' : 'Agotado';
    const isnullRes = t1 !== null ? t1 : 'No registrado';
    const coalesceRes = t1 ?? t2 ?? 'Sin teléfono';

    renderResultTiles(condLabResults, [
      { expr: 'CASE WHEN @stock = 0 ... END', value: `'${caseRes}'` },
      { expr: "IIF(@stock > 0, 'Disponible', 'Agotado')", value: `'${iifRes}'` },
      { expr: "ISNULL(@tel1, 'No registrado')", value: `'${isnullRes}'` },
      { expr: "COALESCE(@tel1, @tel2, 'Sin teléfono')", value: `'${coalesceRes}'` },
    ]);
  }

  [condStock, condTel1, condTel2].forEach((el) => el.addEventListener('input', updateCondLab));
  updateCondLab();

  /* ---------- Protección básica en modo presentación (F12 / Clic derecho) ---------- */
  let guardToastTimer = null;
  function showGuardNotice() {
    let toast = document.getElementById('guardToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'guardToast';
      toast.className = 'guard-toast';
      toast.setAttribute('role', 'status');
      toast.textContent = 'Modo presentación: inspección deshabilitada';
      document.body.appendChild(toast);
    }
    toast.classList.add('is-visible');
    clearTimeout(guardToastTimer);
    guardToastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2000);
  }

  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    showGuardNotice();
  });

  document.addEventListener('keydown', (e) => {
    const key = e.key.toUpperCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;

    const isBlockedShortcut =
      e.key === 'F12' ||
      (ctrlOrMeta && e.shiftKey && (key === 'I' || key === 'J' || key === 'C')) ||
      (e.metaKey && e.altKey && (key === 'I' || key === 'J' || key === 'C' || key === 'U')) ||
      (ctrlOrMeta && key === 'U');

    if (isBlockedShortcut) {
      e.preventDefault();
      e.stopPropagation();
      showGuardNotice();
    }
  });
})();
