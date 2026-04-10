/* ============================================
   PaperFish Photography - Main JS
   ============================================ */

// ============================================
// 工具函数
// ============================================

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

// ============================================
// 导航栏：滚动后显示
// ============================================

function initNav() {
  const nav = $('.nav');
  if (!nav) return;

  const isHomePage = document.body.classList.contains('page-home');

  const update = () => {
    const scrolled = window.scrollY > 80;

    if (isHomePage) {
      // 首页：滚动前隐藏，滚动后显示
      nav.classList.toggle('nav--hidden', !scrolled);
      nav.classList.toggle('nav--visible', scrolled);
    } else {
      // 分区页面：始终显示
      nav.classList.remove('nav--hidden');
      nav.classList.add('nav--visible');
    }
  };

  window.addEventListener('scroll', update, { passive: true });
  update();
}

// ============================================
// Hero 图片加载动画
// ============================================

function initHero() {
  const hero = $('.hero');
  if (!hero) return;

  const img = hero.querySelector('.hero__bg img');
  if (!img) return;

  if (img.complete) {
    hero.classList.add('loaded');
  } else {
    img.addEventListener('load', () => hero.classList.add('loaded'));
  }

  // 视差滚动
  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    const rate = scrolled * 0.3;
    img.style.transform = `scale(1) translateY(${rate}px)`;
  }, { passive: true });
}

// ============================================
// 滚动渐显动画
// ============================================

function initReveal() {
  const items = $$('.reveal');
  if (!items.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -60px 0px'
  });

  items.forEach(item => observer.observe(item));
}

// ============================================
// 照片网格：从 JSON 渲染
// ============================================

async function initGallery() {
  const grid = $('.gallery__grid');
  if (!grid) return;

  const category = grid.dataset.category;
  if (!category) return;

  try {
    const response = await fetch('../data/photos.json');
    const data = await response.json();
    const photos = data[category] || [];

    // 更新数量
    const countEl = $('.gallery__count');
    if (countEl) countEl.textContent = `${photos.length} 张`;

    // 渲染照片卡片
    grid.innerHTML = photos.map((photo, index) => `
      <div class="photo-item reveal reveal--d${(index % 4) + 1}"
           data-index="${index}"
           data-category="${category}">
        <img
          src="${photo.thumb || photo.src}"
          alt="${photo.title}"
          loading="lazy"
        />
        <div class="photo-item__info">
          <div class="photo-item__title">${photo.title}</div>
          <div class="photo-item__meta">
            ${photo.camera || ''} ${photo.lens ? '· ' + photo.lens : ''}
          </div>
        </div>
      </div>
    `).join('');

    // 重新初始化滚动动画（因为是动态插入的）
    initReveal();

    // 绑定点击 → 灯箱
    $$('.photo-item').forEach(item => {
      item.addEventListener('click', () => {
        const index = parseInt(item.dataset.index);
        openLightbox(photos, index);
      });
    });

  } catch (err) {
    console.error('加载照片数据失败:', err);
    grid.innerHTML = '<p style="color:#666; padding:40px;">照片加载失败，请检查 data/photos.json</p>';
  }
}

// ============================================
// 灯箱
// ============================================

let lightboxPhotos = [];
let lightboxIndex = 0;

function openLightbox(photos, index) {
  lightboxPhotos = photos;
  lightboxIndex = index;
  renderLightbox();
  $('.lightbox').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  $('.lightbox').classList.remove('active');
  document.body.style.overflow = '';
}

function renderLightbox() {
  const photo = lightboxPhotos[lightboxIndex];
  if (!photo) return;

  // 图片
  const img = $('.lightbox__img');
  if (img) {
    img.src = photo.src;
    img.alt = photo.title;
  }

  // 计数
  const counter = $('.lightbox__counter');
  if (counter) {
    counter.textContent = `${lightboxIndex + 1} / ${lightboxPhotos.length}`;
  }

  // 标题
  const title = $('.lb-photo-title');
  if (title) title.textContent = photo.title || '未命名';

  const desc = $('.lb-photo-desc');
  if (desc) desc.textContent = photo.desc || '';

  // EXIF 信息
  const exifMap = {
    '.lb-val-camera':   photo.camera   || '—',
    '.lb-val-lens':     photo.lens     || '—',
    '.lb-val-focal':    photo.focal    ? photo.focal + 'mm' : '—',
    '.lb-val-aperture': photo.aperture ? 'f/' + photo.aperture : '—',
    '.lb-val-shutter':  photo.shutter  || '—',
    '.lb-val-iso':      photo.iso      ? 'ISO ' + photo.iso : '—',
    '.lb-val-date':     photo.date     || '—',
    '.lb-val-location': photo.location || '—',
  };

  Object.entries(exifMap).forEach(([sel, val]) => {
    const el = $(sel);
    if (el) el.textContent = val;
  });
}

function initLightbox() {
  const lightbox = $('.lightbox');
  if (!lightbox) return;

  // 关闭按钮
  $('.lightbox__close')?.addEventListener('click', closeLightbox);

  // 点击背景关闭
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // 上一张 / 下一张
  $('.lightbox__prev')?.addEventListener('click', () => {
    lightboxIndex = (lightboxIndex - 1 + lightboxPhotos.length) % lightboxPhotos.length;
    renderLightbox();
  });

  $('.lightbox__next')?.addEventListener('click', () => {
    lightboxIndex = (lightboxIndex + 1) % lightboxPhotos.length;
    renderLightbox();
  });

  // 键盘控制
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') {
      lightboxIndex = (lightboxIndex - 1 + lightboxPhotos.length) % lightboxPhotos.length;
      renderLightbox();
    }
    if (e.key === 'ArrowRight') {
      lightboxIndex = (lightboxIndex + 1) % lightboxPhotos.length;
      renderLightbox();
    }
  });
}

// ============================================
// 首页：从 JSON 渲染分区卡片数量
// ============================================

async function initHomeCounts() {
  const cards = $$('.category-card[data-category]');
  if (!cards.length) return;

  try {
    const response = await fetch('data/photos.json');
    const data = await response.json();

    cards.forEach(card => {
      const cat = card.dataset.category;
      const count = (data[cat] || []).length;
      const countEl = card.querySelector('.category-card__count');
      if (countEl) countEl.textContent = `${count} 张`;
    });
  } catch (err) {
    // 静默失败，数量不显示也没关系
  }
}

// ============================================
// 启动
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initHero();
  initReveal();
  initGallery();
  initLightbox();
  initHomeCounts();
});