(function () {
  'use strict';

  // ---------- Data ----------
  var FRAMES = {
    gallery: { label: 'The Gallery', base: 899 },
    studio: { label: 'The Studio', base: 1299 }
  };

  var COLOURS = {
    walnut: 'Walnut',
    oak: 'Oak',
    black: 'Black'
  };

  var SIZES = {
    small: { label: 'Small', dim: '8\u2033 \u00d7 10\u2033', add: 0 },
    medium: { label: 'Medium', dim: '12\u2033 \u00d7 16\u2033', add: 300 },
    large: { label: 'Large', dim: '16\u2033 \u00d7 20\u2033', add: 650 }
  };

  // Preview environment is chosen automatically based on frame size.
  var SIZE_SCENES = {
    small: { scene: 'table', label: 'On a premium wooden table' },
    medium: { scene: 'console', label: 'On a console table / shelf' },
    large: { scene: 'wall', label: 'On the wall, in a modern living room' }
  };

  var MAX_FILE_BYTES = 10 * 1024 * 1024;
  var ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  // ---------- State ----------
  var state = {
    frame: 'gallery',
    colour: 'walnut',
    size: 'medium',
    qty: 1,
    scene: SIZE_SCENES.medium.scene,
    photoDataUrl: null
  };

  // ---------- DOM refs ----------
  var el = {
    frameOptions: document.querySelectorAll('#frameOptions .frame-option'),
    colourOptions: document.querySelectorAll('#colourOptions .colour-option'),
    sizeOptions: document.querySelectorAll('#sizeOptions .size-option'),
    sceneLabel: document.getElementById('sceneLabel'),

    mockTemplates: document.querySelectorAll('.mock-template'),
    photoTable: document.getElementById('photoTable'),
    photoConsole: document.getElementById('photoConsole'),
    photoWall: document.getElementById('photoWall'),
    placeholderTable: document.getElementById('uploadPlaceholderTable'),
    placeholderConsole: document.getElementById('uploadPlaceholderConsole'),
    placeholderWall: document.getElementById('uploadPlaceholderWall'),

    photoInput: document.getElementById('photoInput'),
    uploadDrop: document.getElementById('uploadDrop'),
    uploadLabel: document.getElementById('uploadLabel'),
    uploadError: document.getElementById('uploadError'),

    colourValue: document.getElementById('colourValue'),

    qtyMinus: document.getElementById('qtyMinus'),
    qtyPlus: document.getElementById('qtyPlus'),
    qtyValue: document.getElementById('qtyValue'),

    sumFrame: document.getElementById('sumFrame'),
    sumColour: document.getElementById('sumColour'),
    sumSize: document.getElementById('sumSize'),
    sumQty: document.getElementById('sumQty'),
    sumPhoto: document.getElementById('sumPhoto'),
    sumTotal: document.getElementById('sumTotal'),

    continueBtn: document.getElementById('continueBtn'),
    continueHint: document.getElementById('continueHint')
  };

  // ---------- Helpers ----------
  function formatRupees(n) {
    return '\u20b9' + n.toLocaleString('en-IN');
  }

  function calcTotal() {
    var unit = FRAMES[state.frame].base + SIZES[state.size].add;
    return unit * state.qty;
  }

  function showError(msg) {
    el.uploadError.textContent = msg;
    el.uploadError.hidden = false;
  }

  function clearError() {
    el.uploadError.hidden = true;
    el.uploadError.textContent = '';
  }

  // ---------- Render ----------
  function renderFrame() {
    el.frameOptions.forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.frame === state.frame);
    });
    el.sumFrame.textContent = FRAMES[state.frame].label;
  }

  function renderColour() {
    el.colourOptions.forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.colour === state.colour);
    });
    el.colourValue.textContent = COLOURS[state.colour];
    el.sumColour.textContent = COLOURS[state.colour];
  }

  function renderSize() {
    el.sizeOptions.forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.size === state.size);
    });
    el.sumSize.textContent = SIZES[state.size].label + ' \u00b7 ' + SIZES[state.size].dim;

    // Size determines the preview environment automatically.
    var sceneInfo = SIZE_SCENES[state.size];
    if (sceneInfo && sceneInfo.scene !== state.scene) {
      state.scene = sceneInfo.scene;
    }
    renderScene();
  }

  function renderScene() {
    var sceneInfo = SIZE_SCENES[state.size];
    el.sceneLabel.textContent = sceneInfo.label;

    // Cross-fade to the real mockup template that matches this size.
    el.mockTemplates.forEach(function (tpl) {
      tpl.classList.toggle('active', tpl.getAttribute('data-scene') === state.scene);
    });
  }

  function renderQty() {
    el.qtyValue.textContent = state.qty;
    el.sumQty.textContent = state.qty;
    el.qtyMinus.disabled = state.qty <= 1;
  }

  function renderPhoto() {
    // The same uploaded photo is placed into every mockup's photo slot
    // (table / console / wall) so switching size is an instant cross-fade
    // between already-populated templates, never a re-crop or re-render.
    var photoEls = [el.photoTable, el.photoConsole, el.photoWall];
    var placeholderEls = [el.placeholderTable, el.placeholderConsole, el.placeholderWall];

    if (state.photoDataUrl) {
      photoEls.forEach(function (img) {
        img.src = state.photoDataUrl;
        img.hidden = false;
        img.classList.add('active');
      });
      placeholderEls.forEach(function (ph) { ph.classList.add('hidden'); });
      el.uploadLabel.textContent = 'Replace photo';
      el.sumPhoto.textContent = 'Uploaded';
    } else {
      photoEls.forEach(function (img) {
        img.hidden = true;
        img.classList.remove('active');
      });
      placeholderEls.forEach(function (ph) { ph.classList.remove('hidden'); });
      el.uploadLabel.textContent = 'Upload your photo';
      el.sumPhoto.textContent = 'Not uploaded';
    }
  }

  function renderTotal() {
    el.sumTotal.textContent = formatRupees(calcTotal());
  }

  function renderContinueState() {
    var ready = !!state.photoDataUrl;
    el.continueBtn.disabled = !ready;
    el.continueHint.textContent = ready
      ? 'You can still change anything above before checkout.'
      : 'Upload a photo to continue';
  }

  function renderAll() {
    renderFrame();
    renderColour();
    renderSize(); // also renders the automatic scene
    renderQty();
    renderPhoto();
    renderTotal();
    renderContinueState();
  }

  // ---------- Preselect frame from a deep link (e.g. index.html?frame=studio) ----------
  function applyDeepLink() {
    try {
      var params = new URLSearchParams(window.location.search);
      var requestedFrame = params.get('frame');
      if (requestedFrame && FRAMES.hasOwnProperty(requestedFrame)) {
        state.frame = requestedFrame;
      }
    } catch (err) {
      /* URLSearchParams unavailable: ignore and use defaults */
    }
  }

  // ---------- Event: Frame ----------
  el.frameOptions.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.frame = btn.dataset.frame;
      renderFrame();
      renderTotal();
    });
  });

  // ---------- Event: Colour ----------
  el.colourOptions.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.colour = btn.dataset.colour;
      renderColour();
    });
  });

  // ---------- Event: Size ----------
  el.sizeOptions.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.size = btn.dataset.size;
      renderSize();
      renderTotal();
    });
  });

  // ---------- Event: Quantity ----------
  el.qtyMinus.addEventListener('click', function () {
    if (state.qty > 1) {
      state.qty -= 1;
      renderQty();
      renderTotal();
    }
  });
  el.qtyPlus.addEventListener('click', function () {
    if (state.qty < 20) {
      state.qty += 1;
      renderQty();
      renderTotal();
    }
  });

  // ---------- Event: Upload ----------
  function handleFile(file) {
    clearError();
    if (!file) return;

    if (ALLOWED_TYPES.indexOf(file.type) === -1) {
      showError('Please upload a JPG, PNG or WEBP image.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      showError('That file is larger than 10MB. Please choose a smaller photo.');
      return;
    }

    var reader = new FileReader();
    reader.onload = function (e) {
      state.photoDataUrl = e.target.result;
      renderPhoto();
      renderContinueState();
    };
    reader.onerror = function () {
      showError('We could not read that file. Please try again.');
    };
    reader.readAsDataURL(file);
  }

  el.photoInput.addEventListener('change', function (e) {
    handleFile(e.target.files && e.target.files[0]);
  });

  ['dragover', 'dragenter'].forEach(function (evt) {
    el.uploadDrop.addEventListener(evt, function (e) {
      e.preventDefault();
      el.uploadDrop.classList.add('dragover');
    });
  });
  ['dragleave', 'dragend'].forEach(function (evt) {
    el.uploadDrop.addEventListener(evt, function () {
      el.uploadDrop.classList.remove('dragover');
    });
  });
  el.uploadDrop.addEventListener('drop', function (e) {
    e.preventDefault();
    el.uploadDrop.classList.remove('dragover');
    var file = e.dataTransfer.files && e.dataTransfer.files[0];
    handleFile(file);
  });

  // ---------- Event: Continue ----------
  el.continueBtn.addEventListener('click', function () {
    if (el.continueBtn.disabled) return;
    // Hand off to the checkout / customer-details step.
    var order = {
      frame: state.frame,
      frameLabel: FRAMES[state.frame].label,
      colour: state.colour,
      colourLabel: COLOURS[state.colour],
      size: state.size,
      sizeLabel: SIZES[state.size].label,
      sizeDim: SIZES[state.size].dim,
      qty: state.qty,
      total: calcTotal(),
      photo: state.photoDataUrl
    };
    try {
      sessionStorage.setItem('cadre_order', JSON.stringify(order));
    } catch (err) {
      /* sessionStorage unavailable: continue without persistence */
    }
    window.location.href = 'customer-details.html';
  });

  // ---------- Init ----------
  applyDeepLink();
  renderAll();
})();
