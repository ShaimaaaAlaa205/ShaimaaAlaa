// test
document.addEventListener('DOMContentLoaded', function() {
  const popup = document.getElementById('gift-product-popup');
  const closeBtn = popup ? popup.querySelector('.gift-popup-close') : null;
  const overlay = popup ? popup.querySelector('.gift-popup-overlay') : null;
  const addToCartBtn = document.getElementById('popup-add-to-cart-btn');
  
  let currentProductData = null;

  document.querySelectorAll('.open-popup-btn').forEach(button => {
    button.addEventListener('click', function(e) {
      e.preventDefault();
      const handle = this.getAttribute('data-product-handle');
      if (!handle || handle === 'example-product') return;

      fetch(`/products/${handle}.js`)
        .then(response => response.json())
        .then(product => {
          currentProductData = product;
          document.getElementById('popup-product-image').src = product.featured_image;
          document.getElementById('popup-product-title').innerText = product.title;
          document.getElementById('popup-product-price').innerText = formatMoney(product.price);
          document.getElementById('popup-product-description').innerHTML = product.description;
          
          const variantsContainer = document.getElementById('popup-product-variants');
          variantsContainer.innerHTML = '';
          
          if (product.variants.length > 1) {
            let optionsHTML = '';
            product.options.forEach((option, optIdx) => {
              const optNameLower = option.name.toLowerCase();
              const isColor = optNameLower.includes('color') || optNameLower.includes('colour');
              
              if (isColor) {
                // شكل الألوان مربعات جنب بعض زي الصورة المطلوبة
                optionsHTML += `<div class="popup-option-group"><label>${option.name}</label><div class="popup-option-values" data-option-index="${optIdx}">`;
                const uniqueValues = [...new Set(product.variants.map(v => v.options[optIdx]))];
                uniqueValues.forEach((val, valIdx) => {
                  const matchingVariant = product.variants.find(v => v.options[optIdx] === val && v.available);
                  const isActive = valIdx === 0 ? 'active' : '';
                  const isDisabled = !matchingVariant ? 'disabled' : '';
                  optionsHTML += `<button type="button" class="popup-option-btn ${isActive} ${isDisabled}" data-value="${val}" data-option-index="${optIdx}">${val}</button>`;
                });
                optionsHTML += `</div></div>`;
              } else {
                // شكل المقاسات Select Dropdown زي الـ Size في الصورة
                optionsHTML += `<div class="popup-option-group"><label>${option.name}</label>`;
                optionsHTML += `<select class="popup-variant-select" data-option-index="${optIdx}">`;
                optionsHTML += `<option value="" disabled selected>Choose your size</option>`;
                const uniqueValues = [...new Set(product.variants.map(v => v.options[optIdx]))];
                uniqueValues.forEach(val => {
                  optionsHTML += `<option value="${val}">${val}</option>`;
                });
                optionsHTML += `</select></div>`;
              }
            });
            variantsContainer.innerHTML = optionsHTML;
            variantsContainer.innerHTML += `<input type="hidden" id="popup-variant-selector" value="${product.variants[0].id}">`;
            
            // ربط الأحداث للألوان والـ Select
            variantsContainer.querySelectorAll('.popup-option-btn').forEach(btn => {
              btn.addEventListener('click', function() {
                if (this.classList.contains('disabled')) return;
                const group = this.parentElement;
                group.querySelectorAll('.popup-option-btn').forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                updateSelectedVariant(product);
              });
            });

            variantsContainer.querySelectorAll('.popup-variant-select').forEach(sel => {
              sel.addEventListener('change', function() {
                updateSelectedVariant(product);
              });
            });

          } else if (product.variants.length === 1) {
            variantsContainer.innerHTML = `<input type="hidden" id="popup-variant-selector" value="${product.variants[0].id}">`;
          }
          
          popup.style.display = 'block';
        })
        .catch(err => console.error(err));
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', () => popup.style.display = 'none');
  if (overlay) overlay.addEventListener('click', () => popup.style.display = 'none');

  if (addToCartBtn) {
    addToCartBtn.addEventListener('click', function() {
      const selector = document.getElementById('popup-variant-selector');
      if (!selector) return;

      const variantId = selector.value;
      let selectedVariantTitle = '';
      document.querySelectorAll('.popup-option-btn.active, .popup-variant-select').forEach(elem => {
        const val = elem.classList.contains('popup-option-btn') ? elem.getAttribute('data-value') : elem.value;
        if (val) selectedVariantTitle += ' ' + val.toLowerCase();
      });

      let itemsToSubmit = [{ id: parseInt(variantId), quantity: 1 }];
      const hasBlack = selectedVariantTitle.includes('black');
      const hasMedium = selectedVariantTitle.includes('m') || selectedVariantTitle.includes('medium');

      if (hasBlack && hasMedium) {
        fetch('/products.json')
          .then(res => res.json())
          .then(data => {
            const jacket = data.products.find(p => p.handle.includes('soft-winter-jacket') || p.title.toLowerCase().includes('soft winter jacket'));
            if (jacket && jacket.variants && jacket.variants.length > 0) {
              itemsToSubmit.push({ id: jacket.variants[0].id, quantity: 1 });
            }
            sendToCart(itemsToSubmit);
          })
          .catch(() => sendToCart(itemsToSubmit));
      } else {
        sendToCart(itemsToSubmit);
      }
    });
  }

  function updateSelectedVariant(product) {
    const selectedValues = [];
    product.options.forEach((opt, idx) => {
      const btnGroup = document.querySelector(`.popup-option-values[data-option-index="${idx}"]`);
      if (btnGroup) {
        const activeBtn = btnGroup.querySelector('.popup-option-btn.active');
        selectedValues.push(activeBtn ? activeBtn.getAttribute('data-value') : '');
      } else {
        const sel = document.querySelector(`.popup-variant-select[data-option-index="${idx}"]`);
        selectedValues.push(sel ? sel.value : '');
      }
    });
    
    const matched = product.variants.find(v => v.options.every((val, idx) => !selectedValues[idx] || val === selectedValues[idx]));
    const selector = document.getElementById('popup-variant-selector');
    if (matched && selector) {
      selector.value = matched.id;
      if (matched.price) {
        document.getElementById('popup-product-price').innerText = formatMoney(matched.price);
      }
    }
  }

  function sendToCart(items) {
    fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: items })
    })
    .then(res => res.json())
    .then(() => {
      popup.style.display = 'none';
      window.location.href = '/cart';
    })
    .catch(err => console.error(err));
  }

  function formatMoney(cents) {
    return '$' + (cents / 100).toFixed(2);
  }
});
