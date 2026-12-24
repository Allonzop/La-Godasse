/* La Godasse : petits comportements du site. Sans ce script, tout reste lisible. */
(function () {
  'use strict';
  var doc = document;
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Ouvert ou fermé, calculé à l'heure de Paris.
     Horaires de la boutique, en minutes depuis minuit (0 = dimanche). */
  var HORAIRES = {
    0: [],
    1: [[840, 1140]],
    2: [[600, 720], [840, 1140]],
    3: [[600, 720], [840, 1140]],
    4: [[600, 720], [840, 1140]],
    5: [[600, 1140]],
    6: [[600, 1140]]
  };
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var NUMERO_JOUR = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function maintenantAParis() {
    try {
      var morceaux = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(new Date());
      var v = {};
      morceaux.forEach(function (m) { v[m.type] = m.value; });
      return {
        jour: NUMERO_JOUR[v.weekday],
        minutes: (parseInt(v.hour, 10) % 24) * 60 + parseInt(v.minute, 10),
        date: Date.UTC(parseInt(v.year, 10), parseInt(v.month, 10) - 1, parseInt(v.day, 10))
      };
    } catch (e) {
      return null;
    }
  }

  /* Jours fériés en France : dates fixes et fêtes calculées depuis Pâques. */
  var JOUR_MS = 86400000;
  function paques(an) {
    var a = an % 19, b = Math.floor(an / 100), c = an % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mois = Math.floor((h + l - 7 * m + 114) / 31), jour = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(an, mois - 1, jour);
  }
  function estFerie(dateUTC) {
    var d = new Date(dateUTC), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    if ([101, 501, 508, 714, 815, 1101, 1111, 1225].indexOf(md) !== -1) { return true; }
    var p = paques(d.getUTCFullYear());
    return [p + JOUR_MS, p + 39 * JOUR_MS, p + 50 * JOUR_MS].indexOf(dateUTC) !== -1;
  }

  function heure(minutes) {
    var h = Math.floor(minutes / 60), m = minutes % 60;
    return h + 'h' + (m ? (m < 10 ? '0' : '') + m : '');
  }

  function calculerStatut() {
    var t = maintenantAParis();
    if (!t || t.jour === undefined) { return null; }
    if (estFerie(t.date)) {
      return { ouvert: false, jour: t.jour, court: 'Jour férié', long: 'Jour férié\u00a0: appelez-nous avant de venir.' };
    }
    var plages = HORAIRES[t.jour];
    for (var i = 0; i < plages.length; i++) {
      if (t.minutes >= plages[i][0] && t.minutes < plages[i][1]) {
        var suite = plages[i + 1];
        return {
          ouvert: true,
          jour: t.jour,
          court: 'Ouvert jusqu’à ' + heure(plages[i][1]),
          long: 'Ouvert jusqu’à ' + heure(plages[i][1]) + (suite ? ', puis de ' + heure(suite[0]) + ' à ' + heure(suite[1]) : '') + '.'
        };
      }
    }
    for (var k = 0; k < 14; k++) {
      var j = (t.jour + k) % 7, liste = estFerie(t.date + k * JOUR_MS) ? [] : HORAIRES[j];
      for (var n = 0; n < liste.length; n++) {
        if (k === 0 && liste[n][0] <= t.minutes) { continue; }
        var quand;
        if (k === 0) { quand = (n > 0 ? 'rouvre à ' : 'ouvre à ') + heure(liste[n][0]); }
        else if (k === 1) { quand = 'ouvre demain à ' + heure(liste[n][0]); }
        else if (k < 7) { quand = 'ouvre ' + JOURS[j] + ' à ' + heure(liste[n][0]); }
        else { quand = 'ouvre le ' + JOURS[j] + ' ' + new Date(t.date + k * JOUR_MS).getUTCDate() + ' à ' + heure(liste[n][0]); }
        return { ouvert: false, jour: t.jour, court: 'Fermé, ' + quand, long: 'Fermé pour le moment, ' + quand + '.' };
      }
    }
    return null;
  }

  function afficherStatut() {
    var s = calculerStatut();
    if (!s) { return; }
    doc.querySelectorAll('[data-statut]').forEach(function (el) {
      var texte = el.querySelector('[data-statut-texte]');
      if (texte) {
        /* Dans la barre, l'état et l'heure sont séparés : sur téléphone, ils passent l'un sous l'autre. */
        var morceaux = el.getAttribute('data-statut') === 'long' ? null : /^(Ouvert|Fermé,) (.+)$/.exec(s.court);
        texte.textContent = morceaux ? morceaux[1] + ' ' : (el.getAttribute('data-statut') === 'long' ? s.long : s.court);
        if (morceaux) {
          var suite = doc.createElement('span');
          suite.className = 'statut__suite';
          suite.textContent = morceaux[2];
          texte.appendChild(suite);
        }
      }
      el.classList.toggle('est-ouvert', s.ouvert);
      el.hidden = false;
    });
    doc.querySelectorAll('[data-jour]').forEach(function (ligne) {
      var oui = parseInt(ligne.getAttribute('data-jour'), 10) === s.jour;
      ligne.classList.toggle('aujourdhui', oui);
      var tag = ligne.querySelector('.tag-jour');
      if (oui && !tag) {
        tag = doc.createElement('span');
        tag.className = 'tag-jour';
        tag.textContent = 'aujourd’hui';
        ligne.querySelector('th').appendChild(tag);
      } else if (!oui && tag) {
        tag.remove();
      }
    });
  }
  afficherStatut();
  setInterval(afficherStatut, 60000);

  /* 2. La barre du haut se compacte quand on descend. */
  var barre = doc.querySelector('.barre');
  if (barre) {
    var attente = false;
    var majBarre = function () {
      barre.classList.toggle('est-compacte', window.scrollY > 24);
      attente = false;
    };
    window.addEventListener('scroll', function () {
      if (!attente) { attente = true; window.requestAnimationFrame(majBarre); }
    }, { passive: true });
    majBarre();
  }

  /* 3. Le rideau se lève sur les cadres encore sous l'écran (jamais sur ce qui est déjà visible). */
  if (!calme && 'IntersectionObserver' in window) {
    var hauteur = window.innerHeight || 800;
    var observateur = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('est-visible');
          observateur.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    doc.querySelectorAll('[data-revele], .etapes, .frise').forEach(function (el) {
      if (el.getBoundingClientRect().top > hauteur) {
        el.classList.add('a-reveler');
        observateur.observe(el);
      }
    });
    doc.querySelectorAll('.etapes li, .frise li').forEach(function (li) {
      li.style.setProperty('--i', Array.prototype.indexOf.call(li.parentNode.children, li));
    });

    /* La frise de l'histoire se dessine, même si elle est déjà à l'écran au chargement. */
    doc.querySelectorAll('.frise').forEach(function (frise) {
      if (frise.classList.contains('a-reveler')) { return; }
      frise.classList.add('a-reveler');
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () { frise.classList.add('est-visible'); });
      });
    });

    /* Le bandeau des marques s'arrête quand il n'est plus à l'écran. */
    var marques = doc.querySelector('.marques');
    if (marques) {
      new IntersectionObserver(function (entrees) {
        entrees.forEach(function (e) { marques.classList.toggle('hors-champ', !e.isIntersecting); });
      }).observe(marques);
    }
  }

  /* 4. Galerie : flèches précédent et suivant sur ordinateur. */
  doc.querySelectorAll('[data-galerie]').forEach(function (bloc) {
    var piste = bloc.querySelector('.galerie');
    var avant = bloc.querySelector('[data-galerie-avant]');
    var apres = bloc.querySelector('[data-galerie-apres]');
    if (!piste || !avant || !apres) { return; }
    var pas = function () { return Math.max(200, piste.clientWidth * 0.7); };
    var fleches = bloc.querySelector('.bande__fleches');
    var maj = function () {
      if (fleches) { fleches.hidden = piste.scrollWidth <= piste.clientWidth + 4; }
      avant.disabled = piste.scrollLeft < 8;
      apres.disabled = piste.scrollLeft + piste.clientWidth > piste.scrollWidth - 8;
    };
    avant.addEventListener('click', function () { piste.scrollBy({ left: -pas(), behavior: calme ? 'auto' : 'smooth' }); });
    apres.addEventListener('click', function () { piste.scrollBy({ left: pas(), behavior: calme ? 'auto' : 'smooth' }); });
    piste.addEventListener('scroll', maj, { passive: true });
    window.addEventListener('resize', maj);
    maj();
  });
})();
