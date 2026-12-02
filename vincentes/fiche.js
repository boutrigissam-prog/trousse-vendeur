// Fiche commerce Vincentes : liste de fiches locale, validation, partage, export/import .json. Aucune requête réseau.
(function () {
  'use strict';
  var CLE_LISTE = 'vincentes-fiches-v1', CLE_COURANTE = 'vincentes-courante-v1', FORMAT = 'vincentes-fiche-v1';
  var MSG_BLOQUE = 'Cet appareil bloque l\'enregistrement : partage la fiche avant de quitter la page';
  var AUTRE = 'Autre';
  var FAMILLES = ['Restauration', 'Alimentation spécialisée', 'Beauté et soins', 'Santé et bien-être', 'Santé esthétique et dentaire', 'Sport et mise en forme', 'Automobile (service)', 'Automobile (vente)', 'Construction et rénovation', 'Services aux entreprises et à la maison', 'Services professionnels', 'Commerce de détail', 'Meubles et maison', 'Immobilier', 'Éducation et enfance', 'Salle d\'événements', 'Loisirs et divertissement', 'Animaux', AUTRE];
  var FAMILLES_PLANS = ['Restauration', 'Alimentation spécialisée'];
  var JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  var OUI_NON = ['Oui', 'Non'];
  var PLANS = [
    '1-extérieur · large : façade et enseigne, de jour et de soir / Storefront and sign, day and evening',
    '2-intérieur · large : salle vide / Empty dining room',
    '2-intérieur · moyen : salle avec des clients (avec leur accord) / Room with guests (with their consent)',
    '2-intérieur · moyen : le serveur pose l\'assiette / The server sets down the plate',
    '2-intérieur · serré : déco, menu, vaisselle / Decor, menu, tableware',
    '2-intérieur · large puis moyen : l\'équipe en groupe, puis chacun / The team as a group, then each person',
    '2-intérieur · moyen : le patron dit une phrase face à la caméra / The owner says one line to camera',
    '3-cuisine · moyen : feu, poêle, découpe / Flame, pan, chopping',
    '3-cuisine · serré : les mains du chef / The chef\'s hands',
    '4-plats · moyen puis serré : le dressage du plat vedette, puis l\'assiette finie / Plating the star dish, then the finished plate',
    '4-plats · serré : vapeur, sauce versée, croustillant / Steam, sauce pour, crunch',
    '4-plats · moyen puis serré : la boisson préparée, puis le verre fini / The drink being made, then the finished glass',
    '4-plats · serré : le spécial ou l\'offre du mois, fichier « special-… » / The month\'s special or offer, file "special-…"'
  ];
  var REGLES = [
    'Ranger chaque clip dans 03-rushes / date / espace / large, moyen ou serré. / File each clip in 03-rushes / date / space / wide, medium or close.',
    'Premier tournage : environ 2 h. Ensuite, 30 min à 1 h par mois. / First shoot: about 2 h. Then 30 min to 1 h a month.',
    'Tenir chaque plan 8 à 10 secondes, sans bouger. / Hold each shot 8 to 10 seconds, steady.',
    'Mélanger les plans larges, moyens et serrés. / Mix wide, medium and close shots.',
    'Vertical en 1080p, ou horizontal en 4K minimum (pour recadrer en vertical). / Vertical in 1080p, or horizontal in 4K minimum (to crop to vertical).',
    'Un dossier par tournage : même lieu, même jour. / One folder per shoot: same place, same day.',
    'Pas de musique forte pendant le tournage : la musique est posée au montage. / No loud music while filming: music is added in the edit.',
    'Trépied ou stabilisateur. / Tripod or gimbal.',
    'Une personne reconnaissable = une autorisation signée. / A recognisable person = a signed release.'
  ];
  function reseau(p, nom) {
    return [['sub', nom], [p + '_compte', 'Compte / Handle', 'text'], [p + '_abonnes', 'Abonnés / Followers', 'num'],
      [p + '_dernier', 'Dernier post / Last post', 'date'], [p + '_posts', 'Posts par mois / Posts per month', 'num']];
  }
  // [nom, libellé "FR / EN", type, options|aide] ; types : text tel email area num date month r c + spéciaux
  var SECTIONS = [
    { id: 'essentiel', titre: 'L\'essentiel / The essentials', ouvert: true, champs: [
      ['nom', 'Nom du commerce / Business name', 'text', 'req'],
      ['famille', 'Famille de métier / Trade family', 'famille'],
      ['metier', 'Métier précis / Specific trade', 'text'],
      ['tel', 'Téléphone / Phone', 'tel', 'req'],
      ['adresse', 'Adresse / Address', 'text'],
      ['quartier', 'Quartier / Neighbourhood', 'text'],
      ['site', 'Site web / Website', 'text'],
      ['interet', 'Intérêt / Interest', 'r', ['Chaud', 'Tiède', 'Froid']],
      ['produits', 'Produits envisagés / Products considered', 'c', ['Contenu du mois', 'Gestion des réseaux', 'Site web']],
      ['lien_drive', 'Lien du dossier Drive du commerce / Business Drive folder link', 'text'],
      ['manque', 'Ce qui manque / What is missing', 'area'],
      ['notes', 'Notes libres / Free notes', 'area', 'micro']
    ] },
    { id: 'qualifier', titre: 'Qualifier avant de vendre / Qualify first', champs: [].concat(
      reseau('ig', 'Instagram'), reseau('tt', 'TikTok'), reseau('fb', 'Facebook'),
      [['sub', 'Avis Google / Google reviews'], ['avis_note', 'Note sur 5 / Rating out of 5', 'num'], ['avis_nb', 'Nombre d\'avis / Number of reviews', 'num'],
       ['sub', 'Agence et taille / Agency and size'],
       ['agence', 'Paie déjà une agence ou un pigiste / Already pays an agency or freelancer', 'r', ['Oui', 'Non', 'Ne sait pas']],
       ['agence_mois', 'Combien par mois / How much per month', 'text'],
       ['employes', 'Nombre d\'employés / Employees', 'num'],
       ['volume', 'Volume / Volume', 'r', ['Petit', 'Moyen', 'Gros']]]) },
    { id: 'commerce', titre: 'Le commerce / The business', champs: [
      ['sub', 'Horaires / Opening hours'], ['horaires'],
      ['sub', 'Personne contact / Contact'],
      ['note', 'Demande la permission avant de noter des coordonnées personnelles (Loi 25). / Ask permission before noting personal details.'],
      ['ct_nom', 'Nom / Name', 'text'], ['ct_role', 'Rôle / Role', 'text'],
      ['ct_courriel', 'Courriel / Email', 'email'], ['ct_cell', 'Cellulaire / Mobile', 'tel'],
      ['valide', 'Qui valide au commerce / Who approves at the business', 'text'],
      ['langues', 'Langues de publication / Posting languages', 'r', ['FR', 'EN', 'Les deux']],
      ['youtube', 'YouTube', 'text'], ['autre_compte', 'Autre compte / Other account', 'text']
    ] },
    { id: 'marque', titre: 'La marque / Brand', champs: [
      ['note', 'Rapportez seulement le logo, le fichier d\'origine, dans 02-marque. Les couleurs et les polices, on les tire du logo et de vos images. / Bring only the logo (original file, in 02-marque). We derive the colours and fonts from it.'],
      ['logo', 'Logo / Logo', 'r', ['Fichier reçu', 'À récupérer', 'Pas de logo']],
      ['ton', 'Ton (chaleureux, chic, festif, familial…) / Tone', 'text'],
      ['mots_utiliser', 'Mots à utiliser / Words to use', 'area'],
      ['mots_eviter', 'Mots ou sujets à éviter / Words or topics to avoid', 'area'],
      ['jamais_montrer', 'Ce qu\'on ne montre jamais / Never show', 'area']
    ] },
    { id: 'mois', titre: 'Le mois / This month', champs: [
      ['mois', 'Mois / Month', 'month'],
      ['offre', 'Offre ou cadeau du mois / Offer or gift of the month', 'text'],
      ['vedette', 'Plat ou produit vedette / Star dish or product', 'text'],
      ['evenements', 'Événements et dates clés / Events and key dates', 'area'],
      ['cta', 'Appel à l\'action / Call to action', 'r', ['Réserver', 'Venir', 'Commander', 'Appeler', 'Autre']],
      ['cta_lien', 'Lien de l\'appel à l\'action / Call-to-action link', 'text']
    ] },
    { id: 'produits', titre: 'Produits phares / Top products', champs: [
      ['note', '5 à 10 plats ou services, avec leur prix. Ils servent à écrire les textes des vidéos. / 5 to 10 dishes or services with their price; they feed the video captions.'],
      ['produits_phares']
    ] },
    { id: 'contenu', titre: 'Le contenu voulu / Content wanted', champs: [
      ['n_reels', 'Reels / TikTok : combien / how many', 'num'],
      ['n_stories', 'Stories : combien / how many', 'num'],
      ['n_affiches', 'Affiches : combien / Posters: how many', 'num'],
      ['affiches_pour', 'Affiches : pour quoi (publication, story, impression) / for what', 'text'],
      ['remarques', 'Remarques / Notes', 'area']
    ] },
    { id: 'tournage', titre: 'Le tournage / The shoot', champs: [
      ['t_date', 'Date / Date', 'date'],
      ['t_par', 'Filmé par / Filmed by', 'text'],
      ['t_materiel', 'Caméra ou téléphone / Camera or phone', 'text'],
      ['t_format', 'Vertical ou horizontal / Vertical or horizontal', 'r', ['Vertical', 'Horizontal']],
      ['t_resolution', 'Résolution (horizontal : 4K minimum) / Resolution', 'text'],
      ['t_duree', 'Durée totale des rushes / Total footage length', 'text'],
      ['t_lien', 'Lien du dossier 03-rushes / Link to the 03-rushes folder', 'text'],
      ['t_personnes', 'Personnes à l\'écran : prénom, rôle / People on screen: first name, role', 'area'],
      ['t_droit', 'Autorisations de droit à l\'image signées / Image releases signed', 'r', OUI_NON],
      ['regles']
    ] },
    { id: 'plans', titre: 'Plans tournés / Shots filmed', champs: [['plans']] }
  ];
  var form = document.getElementById('fiche'), elStatut = document.getElementById('statut');

  // ---------- stockage (peut être bloqué) ----------
  function lireCle(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ecrireCle(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function effacerCle(k) { try { localStorage.removeItem(k); } catch (e) { /* idem */ } }

  // ---------- construction du formulaire ----------
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function choix(n, type, opts, bloc) {
    return '<div class="choix' + (bloc ? ' bloc' : '') + '">' + opts.map(function (o) {
      return '<label><input type="' + type + '" name="' + n + '" value="' + esc(o) + '"> ' + esc(o) + '</label>';
    }).join('') + '</div>';
  }
  function horairesHtml() {
    return '<div id="horaires">' + JOURS.map(function (j, i) {
      return '<div class="jour"><b>' + j + '</b>' +
        '<div><label for="ho' + i + '">Ouverture</label><input type="time" id="ho' + i + '" name="ouv' + i + '"></div>' +
        '<div><label for="hf' + i + '">Fermeture</label><input type="time" id="hf' + i + '" name="fer' + i + '"></div>' +
        '<label class="ferme"><input type="checkbox" name="ferme' + i + '" value="oui"> Fermé</label></div>';
    }).join('') + '</div>';
  }
  var NB_PRODUITS = 10;
  function produitsHtml() {
    var h = '';
    for (var i = 1; i <= NB_PRODUITS; i++) {
      h += '<div class="produit"><b>' + i + '</b>' +
        '<input type="text" name="p' + i + '_nom" placeholder="Nom / Name" aria-label="Produit ' + i + ' : nom">' +
        '<input type="text" name="p' + i + '_prix" placeholder="Prix / Price" inputmode="decimal" aria-label="Produit ' + i + ' : prix">' +
        '<input type="text" name="p' + i + '_desc" placeholder="En quelques mots / In a few words" aria-label="Produit ' + i + ' : description"></div>';
    }
    return h;
  }
  function champHtml(f) {
    var n = f[0], lib = f[1], t = f[2], x = f[3], req = x === 'req', id = 'f-' + n;
    if (n === 'produits_phares') return produitsHtml();
    if (n === 'sub') return '<p class="sous">' + esc(lib) + '</p>';
    if (n === 'note') return '<p class="aide">' + esc(lib) + '</p>';
    if (n === 'horaires') return horairesHtml();
    if (n === 'regles') return '<p class="sous">Règles de tournage / Shooting rules</p><ul class="regles">' + REGLES.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>';
    if (n === 'plans') return '<div id="bloc-plans">' + choix('plans', 'checkbox', PLANS, true) + '</div>' +
      '<p class="aide" id="plans-autre">Autre métier : on vous envoie sa liste de plans. / Other trade: we send you its shot list.</p>';
    var h = '<label' + (t === 'r' || t === 'c' ? '' : ' for="' + id + '"') + '>' + esc(lib) + (req || n === 'famille' ? ' *' : '') + '</label>';
    if (t === 'r' || t === 'c') return h + choix(n, t === 'r' ? 'radio' : 'checkbox', x);
    if (t === 'famille') return h + '<select id="f-famille" name="famille" required><option value="">Choisir…</option>' + FAMILLES.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select>' +
      '<p class="erreur" id="err-famille" hidden>Choisis une famille de métier.</p>' +
      '<input type="text" id="f-famille_autre" name="famille_autre" placeholder="Précisez / Specify" aria-label="Précisez la famille" hidden style="margin-top:8px">';
    var tag = t === 'area' ? '<textarea id="' + id + '" name="' + n + '"></textarea>' :
      '<input id="' + id + '" name="' + n + '" type="' + ({ tel: 'tel', email: 'email', num: 'number', date: 'date', month: 'month' }[t] || 'text') + '"' +
      (t === 'num' ? ' min="0" step="any" inputmode="decimal"' : '') + (t === 'tel' ? ' inputmode="tel"' : '') + (n === 'site' || /lien/.test(n) ? ' inputmode="url"' : '') + (req ? ' required' : '') + '>';
    var aide = x === 'micro' ? '<p class="aide">🎤 Astuce : touche le micro du clavier et dicte au lieu d\'écrire. / Tip: use the keyboard microphone to dictate.</p>' : '';
    return h + aide + tag + (req ? '<p class="erreur" id="err-' + n + '" hidden>Ce champ est obligatoire.</p>' : '');
  }
  function construireForm() {
    document.getElementById('sections').innerHTML = SECTIONS.map(function (s) {
      var corps = s.champs.map(champHtml).join('');
      return s.ouvert
        ? '<fieldset class="carte"><legend>' + esc(s.titre) + '</legend>' + corps + '</fieldset>'
        : '<details class="carte" id="s-' + s.id + '" style="padding:16px"><summary>' + esc(s.titre) + '</summary>' + corps + '</details>';
    }).join('');
  }
  function selFam() { return document.getElementById('f-famille'); }
  function majFamille() {
    var f = selFam().value;
    document.getElementById('f-famille_autre').hidden = f !== AUTRE;
    var plans = FAMILLES_PLANS.indexOf(f) >= 0;
    document.getElementById('bloc-plans').hidden = !plans;
    document.getElementById('plans-autre').hidden = plans;
  }

  // ---------- état du formulaire (seuls les champs remplis) ----------
  function etat() {
    var c = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') { if (el.checked) (c[el.name] = c[el.name] || []).push(el.value); }
      else if (el.type === 'radio') { if (el.checked) c[el.name] = el.value; }
      else if (el.value.trim()) c[el.name] = el.value.trim();
    });
    return { champs: c };
  }
  function appliquer(e) {
    form.reset();
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || !(el.name in e.champs)) return;
      var v = e.champs[el.name];
      if (el.type === 'checkbox') el.checked = Array.isArray(v) && v.indexOf(el.value) >= 0;
      else if (el.type === 'radio') el.checked = v === el.value;
      else el.value = v;
    });
    majFamille();
  }

  // ---------- code dossier, dates ----------
  function codeDossier(nom) {
    return (nom || 'sans-nom').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/&/g, ' et ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'sans-nom';
  }
  function deuxCh(n) { return ('0' + n).slice(-2); }
  function aujourdhui() { var d = new Date(); return d.getFullYear() + '-' + deuxCh(d.getMonth() + 1) + '-' + deuxCh(d.getDate()); }
  function maintenant() { var d = new Date(); return aujourdhui() + ' ' + deuxCh(d.getHours()) + ':' + deuxCh(d.getMinutes()); }

  // ---------- texte et JSON ----------
  function donnees(e) { return { format: FORMAT, code: codeDossier(e.champs.nom), champs: e.champs }; }
  function lignesSection(s, c) {
    var out = [];
    s.champs.forEach(function (f) {
      var n = f[0], v;
      if (n === 'sub') { out.push({ sub: f[1].split(' / ')[0] }); return; }
      if (n === 'horaires') {
        JOURS.forEach(function (j, i) {
          var t = c['ferme' + i] ? 'fermé' : (c['ouv' + i] || c['fer' + i] ? (c['ouv' + i] || '?') + ' – ' + (c['fer' + i] || '?') : '');
          if (t) out.push({ l: j + ' : ' + t });
        });
      } else if (n === 'plans') {
        (c.plans || []).forEach(function (p) { out.push({ l: '- ' + p.split(' / ')[0] }); });
      } else if (n === 'produits_phares') {
        for (var i = 1; i <= NB_PRODUITS; i++) {
          var p = 'p' + i + '_';
          if (c[p + 'nom']) out.push({ l: '- ' + c[p + 'nom'] + (c[p + 'prix'] ? ' — ' + c[p + 'prix'] : '') + (c[p + 'desc'] ? ' : ' + c[p + 'desc'] : '') });
        }
      } else if (f[1] && f[2]) {
        v = c[n];
        if (n === 'famille' && v === AUTRE && c.famille_autre) v = c.famille_autre;
        if (Array.isArray(v)) v = v.join(', ');
        if (v) out.push({ l: f[1].split(' / ')[0] + ' : ' + v });
      }
    });
    // un sous-titre n'est gardé que s'il est suivi d'une ligne remplie
    return out.filter(function (x, i) { return !x.sub || (out[i + 1] && !out[i + 1].sub); })
      .map(function (x) { return x.sub ? x.sub.toUpperCase() : x.l; });
  }
  function construire(e) {
    var c = e.champs, nom = c.nom || 'Sans nom';
    var out = ['FICHE VINCENTES · ' + nom + ' · ' + aujourdhui(), 'Code dossier : ' + codeDossier(c.nom)];
    SECTIONS.forEach(function (s, i) {
      var l = lignesSection(s, c);
      if (l.length) out.push('', (i + 1) + '. ' + s.titre.split(' / ')[0].toUpperCase(), l.join('\n'));
    });
    return { titre: 'Fiche Vincentes · ' + nom, texte: out.join('\n') + '\n\n--- données ---\n' + JSON.stringify(donnees(e), null, 2), nom: c.nom || '' };
  }

  // ---------- validation ----------
  function valider() {
    var requis = [['f-nom', 'err-nom'], ['f-famille', 'err-famille'], ['f-tel', 'err-tel']], premier = null;
    requis.forEach(function (r) {
      var champ = document.getElementById(r[0]), err = document.getElementById(r[1]), vide = !champ.value.trim();
      err.hidden = !vide;
      champ.classList.toggle('invalide', vide);
      champ.setAttribute('aria-invalid', vide ? 'true' : 'false');
      if (vide) { champ.setAttribute('aria-describedby', r[1]); if (!premier) premier = champ; }
    });
    if (premier) { premier.focus(); premier.scrollIntoView({ block: 'center' }); message('Il manque des champs obligatoires.'); return false; }
    return true;
  }
  function message(t) { elStatut.textContent = t; elPStatut.textContent = t; }

  // ---------- actions ----------
  function copierTexte(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    return new Promise(function (ok, ko) {
      var a = document.createElement('textarea');
      a.value = t; a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select();
      try { document.execCommand('copy') ? ok() : ko(new Error('copie refusée')); } catch (x) { ko(x); } finally { document.body.removeChild(a); }
    });
  }
  function copier(t, ok, fait) {
    copierTexte(t).then(function () { message(ok); if (fait) fait(); }, function () { message('Copie impossible : utilise « Télécharger ».'); });
  }
  function telecharger(texte, fichier, type) {
    var url = URL.createObjectURL(new Blob([texte], { type: type + ';charset=utf-8' }));
    var a = document.createElement('a');
    a.href = url; a.download = fichier;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  // ---------- liste de fiches ----------
  var fiches = [], cour = null, elBarre = document.getElementById('fiche-en-cours'), elCompte = document.getElementById('mes-fiches');
  var elEnregistree = document.getElementById('fiche-enregistree');
  var elPanneau = document.getElementById('panneau'), elListe = document.getElementById('p-liste'), elPStatut = document.getElementById('p-statut');
  var elBloque = document.createElement('p');
  elBloque.className = 'erreur'; elBloque.hidden = true; elBloque.textContent = MSG_BLOQUE;
  elBarre.parentNode.parentNode.insertBefore(elBloque, elBarre.parentNode.nextSibling);

  function nouvelleFiche(e) {
    var t = maintenant();
    return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), creee: t, modifiee: t, envoyee: '', statut: 'brouillon', nom: '', code: codeDossier(''), etat: e || { champs: {} } };
  }
  function persister() {
    var ok = ecrireCle(CLE_LISTE, JSON.stringify(fiches)) && ecrireCle(CLE_COURANTE, cour.id);
    elBloque.hidden = ok;
    return ok;
  }
  function statutTexte(f) { return f.statut === 'envoyee' ? 'Partagée le ' + f.envoyee : f.statut === 'modifiee' ? 'Modifiée depuis le partage' : 'Brouillon'; }
  function majBarre() {
    elBarre.textContent = 'Fiche en cours : ' + (cour.nom || 'Nouvelle fiche');
    elCompte.textContent = 'Mes fiches (' + fiches.length + ')';
    elEnregistree.textContent = fiches.indexOf(cour) >= 0 ? '✓ Enregistrée sur cet appareil à ' + cour.modifiee.slice(-5) : 'Pas encore enregistrée';
  }
  function aDuContenu(e) { return Object.keys(e.champs).length > 0; }
  function confirmerSurBouton(bouton, texte) {
    var avant = bouton.textContent;
    bouton.textContent = texte;
    setTimeout(function () { bouton.textContent = avant; }, 2000);
  }
  function ajouterSiAbsente() { if (fiches.indexOf(cour) < 0) fiches.push(cour); }
  function sauver() {
    var e = etat();
    cour.etat = e; cour.nom = e.champs.nom || ''; cour.code = codeDossier(cour.nom); cour.modifiee = maintenant();
    if (cour.statut === 'envoyee') cour.statut = 'modifiee';
    ajouterSiAbsente(); persister(); majBarre();
  }
  function marquerEnvoyee() { cour.statut = 'envoyee'; cour.envoyee = aujourdhui(); cour.modifiee = maintenant(); ajouterSiAbsente(); persister(); majBarre(); }
  function reinitialiserErreurs() {
    document.querySelectorAll('.erreur[id^="err-"]').forEach(function (e) { e.hidden = true; });
    document.querySelectorAll('.invalide').forEach(function (e) { e.classList.remove('invalide'); });
    message('');
  }
  function afficher(f) { cour = f; appliquer(f.etat); reinitialiserErreurs(); majBarre(); ecrireCle(CLE_COURANTE, f.id); }
  function ouvrir(f) { afficher(f); fermerPanneau(); window.scrollTo(0, 0); }
  function garderCourante() {
    if (!aDuContenu(etat())) return '';
    sauver(); return cour.nom || 'sans nom';
  }
  function nouvelle() {
    var precedente = garderCourante();
    afficher(nouvelleFiche()); fermerPanneau(); window.scrollTo(0, 0);
    message(precedente ? 'Fiche « ' + precedente + ' » enregistrée. Nouvelle fiche ouverte.' : 'Nouvelle fiche ouverte.');
    confirmerSurBouton(document.getElementById('nouvelle'), precedente ? '✓ Ancienne gardée' : '✓ Prête');
  }
  function recentes() {
    return fiches.slice().sort(function (a, b) { return a.modifiee < b.modifiee ? 1 : a.modifiee > b.modifiee ? -1 : (a.creee < b.creee ? 1 : -1); });
  }
  function supprimer(f) {
    if (!confirm('Supprimer la fiche de ' + (f.nom || 'Nouvelle fiche') + ' ? Elle sera perdue si elle n\'a pas été partagée')) return;
    fiches.splice(fiches.indexOf(f), 1);
    if (f === cour) { var r = recentes(); afficher(r.length ? r[0] : nouvelleFiche()); }
    persister(); majBarre(); rendreListe();
  }
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt) n.textContent = txt; return n; }
  function boutonLigne(txt, cls, fn) { var b = el('button', 'btn ' + cls, txt); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function rendreListe() {
    elListe.innerHTML = '';
    if (!fiches.length) elListe.appendChild(el('p', 'aide', 'Aucune fiche enregistrée pour l\'instant.'));
    recentes().forEach(function (f) {
      var l = el('div', 'fiche-ligne' + (f === cour ? ' cour' : '')), b = el('div', 'boutons');
      l.appendChild(el('b', '', f.nom || 'Nouvelle fiche'));
      l.appendChild(el('small', '', 'Dossier : ' + f.code));
      l.appendChild(el('small', '', f.modifiee + ' · ' + statutTexte(f)));
      b.appendChild(boutonLigne('Ouvrir', '', function () { ouvrir(f); }));
      b.appendChild(boutonLigne('Supprimer', 'danger', function () { supprimer(f); }));
      l.appendChild(b); elListe.appendChild(l);
    });
  }
  function ouvrirPanneau() { rendreListe(); elPStatut.textContent = ''; elPanneau.hidden = false; elPanneau.scrollTop = 0; }
  function fermerPanneau() { elPanneau.hidden = true; }

  // ---------- import .json ----------
  function lireFiche(brut) {
    var d;
    try { d = JSON.parse(brut); } catch (x) { return null; }
    if (!d || d.format !== FORMAT || !d.champs || typeof d.champs !== 'object' || Array.isArray(d.champs)) return null;
    var c = {};
    Object.keys(d.champs).forEach(function (k) {
      var v = d.champs[k];
      if (typeof v === 'string' || (Array.isArray(v) && v.every(function (x) { return typeof x === 'string'; }))) c[k] = v;
    });
    return { champs: c };
  }
  function importer(fichier) {
    var r = new FileReader();
    r.onload = function () {
      var e = lireFiche(String(r.result));
      if (!e) { message('Ce fichier n\'est pas une fiche Vincentes (.json).'); return; }
      garderCourante();
      var f = nouvelleFiche(e);
      f.nom = e.champs.nom || ''; f.code = codeDossier(f.nom);
      fiches.push(f); afficher(f); persister(); majBarre(); fermerPanneau(); window.scrollTo(0, 0);
      message('Fiche « ' + (f.nom || 'sans nom') + ' » importée.');
    };
    r.onerror = function () { message('Lecture du fichier impossible.'); };
    r.readAsText(fichier);
  }
  var elFichier = document.getElementById('fichier-import');
  elFichier.addEventListener('change', function () { if (elFichier.files[0]) importer(elFichier.files[0]); elFichier.value = ''; });
  function choisirFichier() { elFichier.click(); }

  document.getElementById('partager').addEventListener('click', function () {
    if (!valider()) return;
    var f = construire(etat());
    if (navigator.share) {
      navigator.share({ title: f.titre, text: f.texte }).then(function () { marquerEnvoyee(); }, function (x) {
        if (x && x.name === 'AbortError') return;
        copier(f.texte, 'Partage impossible : la fiche a été copiée.', marquerEnvoyee);
      });
    } else copier(f.texte, 'Partage indisponible ici : la fiche a été copiée.', marquerEnvoyee);
  });
  document.getElementById('enregistrer').addEventListener('click', function () {
    sauver();
    message('✓ Fiche ' + (cour.nom ? '« ' + cour.nom + ' » ' : '') + 'enregistrée sur cet appareil.' + (cour.nom ? '' : ' Pense à mettre le nom du commerce.'));
    confirmerSurBouton(this, '✓ Enregistrée');
  });
  document.getElementById('telecharger').addEventListener('click', function () {
    if (!valider()) return;
    var f = construire(etat());
    telecharger(f.texte, 'fiche-' + codeDossier(f.nom) + '-' + aujourdhui() + '.txt', 'text/plain');
    message('Fichier .txt téléchargé.'); marquerEnvoyee();
  });
  document.getElementById('telecharger-json').addEventListener('click', function () {
    if (!valider()) return;
    var d = donnees(etat());
    telecharger(JSON.stringify(d, null, 2), d.code + '.json', 'application/json');
    message('Fichier ' + d.code + '.json téléchargé : à ranger dans 01-fiche du Drive.');
  });
  document.getElementById('importer').addEventListener('click', choisirFichier);
  document.getElementById('p-importer').addEventListener('click', choisirFichier);
  document.getElementById('nouvelle').addEventListener('click', nouvelle);
  document.getElementById('p-nouvelle').addEventListener('click', nouvelle);
  document.getElementById('p-fermer').addEventListener('click', fermerPanneau);
  elCompte.addEventListener('click', ouvrirPanneau);
  form.addEventListener('input', sauver);
  form.addEventListener('change', function (ev) { if (ev.target.name === 'famille') majFamille(); sauver(); });
  form.addEventListener('submit', function (ev) { ev.preventDefault(); });

  // ---------- démarrage ----------
  function jsonOu(brut, defaut) { try { return brut ? JSON.parse(brut) : defaut; } catch (e) { return defaut; } }
  function demarrer() {
    construireForm();
    var l = jsonOu(lireCle(CLE_LISTE), []);
    fiches = Array.isArray(l) ? l.filter(function (f) { return f && f.id && f.etat && f.etat.champs; }) : [];
    var id = lireCle(CLE_COURANTE);
    var choisie = fiches.filter(function (x) { return x.id === id; })[0] || recentes()[0] || null;
    afficher(choisie || nouvelleFiche());
    if (choisie) message('Fiche restaurée.');
    if (!ecrireCle('vincentes-test', '1')) elBloque.hidden = false; else effacerCle('vincentes-test');
  }
  demarrer();
})();
