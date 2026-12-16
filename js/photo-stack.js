(function(global) {
  "use strict";
  const DEFAULTS = {
    width: 142,
    height: 190,
    peek: 15,
    peekStep: 12,
    rotStep: 2.2,
    scaleStep: .08,
    flingVel: .4,
    counter: false,
    onTap: null,
    onChange: null
  };
  class PhotoStack {
    constructor(container, images, options) {
      this.el = typeof container === "string" ? document.querySelector(container) : container;
      this.images = images.slice();
      this.opt = Object.assign({}, DEFAULTS, options || {});
      this.cur = 0;
      this._anim = null;
      this._animDir = 0;
      this._build();
      this._bindGesture();
      this._apply();
    }
    _build() {
      const o = this.opt;
      this.stage = document.createElement("div");
      this.stage.className = "pstack-stage";
      this.stage.style.width = o.width + "px";
      this.stage.style.height = o.height + "px";
      this.cards = this.images.map((src, i) => {
        const c = document.createElement("div");
        c.className = "pstack-card";
        c.dataset.i = i;
        const im = document.createElement("img");
        im.src = src;
        im.draggable = false;
        c.appendChild(im);
        this.stage.appendChild(c);
        return c;
      });
      if (o.counter && this.images.length > 1) {
        this.badge = document.createElement("span");
        this.badge.className = "pstack-badge";
        this.stage.appendChild(this.badge);
      }
      this.el.appendChild(this.stage);
    }
    _lr(cur) {
      const n = this.cards.length;
      const la = cur, ra = n - 1 - cur;
      let L = Math.min(la, 1), R = Math.min(ra, 1);
      if (L + R < 2) {
        L = Math.min(la, 2 - R);
        R = Math.min(ra, 2 - L);
      }
      return [ L, R ];
    }
    _apply() {
      const o = this.opt, cur = this.cur;
      const [L, R] = this._lr(cur);
      this.cards.forEach((c, i) => {
        let t, z, op = 1;
        if (i < cur) {
          const d = cur - i;
          t = `translateX(${-o.peek - (d - 1) * o.peekStep}px) rotate(${-o.rotStep * d}deg) scale(${1 - o.scaleStep * d})`;
          z = 40 - d;
          op = d > L ? 0 : 1;
        } else if (i === cur) {
          t = "translateX(0)";
          z = 100;
        } else {
          const d = i - cur;
          t = `translateX(${o.peek + (d - 1) * o.peekStep}px) rotate(${o.rotStep * d}deg) scale(${1 - o.scaleStep * d})`;
          z = 100 - d;
          op = d > R ? 0 : 1;
        }
        c.style.transform = t;
        c.style.zIndex = z;
        c.style.opacity = op;
      });
      if (this.badge) this.badge.textContent = cur + 1 + "/" + this.cards.length;
    }
    _progress(dx, D) {
      return Math.min(1, Math.abs(dx) / Math.max(120, D || 240));
    }
    _scrub(dir, p) {
      const o = this.opt, cards = this.cards, cur = this.cur;
      const w = this.stage.offsetWidth || o.width;
      const maxX = w * .52;
      cards.forEach(c => {
        c.style.transition = "none";
      });
      this._apply();
      if (dir < 0 && cur >= cards.length - 1 || dir > 0 && cur <= 0) {
        cards[cur].style.transform = `translateX(${dir * 24 * p}px) rotate(${dir * 2.5 * p}deg)`;
        cards[cur].style.zIndex = 110;
        const n1 = cards[cur + dir], n2 = cards[cur + dir * 2];
        if (n1) n1.style.transform = `translateX(${dir * (o.peek + 8 * p)}px) rotate(${dir * o.rotStep}deg) scale(${1 - o.scaleStep})`;
        if (n2) n2.style.transform = `translateX(${dir * (o.peek + o.peekStep + 5 * p)}px) rotate(${dir * o.rotStep * 2}deg) scale(${1 - o.scaleStep * 2})`;
        return;
      }
      let cx, rot, sc;
      if (p <= .5) {
        const q = p / .5;
        cx = dir * maxX * q;
        rot = dir * 8 * q;
        sc = 1;
      } else {
        const q = (p - .5) / .5;
        cx = dir * (maxX - (maxX - o.peek) * q);
        rot = dir * (8 - (8 - o.rotStep) * q);
        sc = 1 - o.scaleStep * q;
      }
      cards[cur].style.transform = `translateX(${cx}px) rotate(${rot}deg) scale(${sc})`;
      cards[cur].style.zIndex = p < .5 ? 110 : 102;
      const nt = cards[cur - dir];
      nt.style.transform = `translateX(${-dir * o.peek * (1 - p)}px) rotate(${-dir * o.rotStep * (1 - p)}deg) scale(${1 - o.scaleStep + o.scaleStep * p})`;
      nt.style.opacity = 1;
      nt.style.zIndex = 105;
      const qq = Math.max(0, (p - .5) / .5);
      const nn = cards[cur - dir * 2];
      if (nn) {
        const [Lb, Rb] = this._lr(cur);
        if (dir < 0 ? 2 <= Rb : 2 <= Lb) {
          nn.style.transform = `translateX(${-dir * (o.peek + o.peekStep * (1 - p))}px) rotate(${-dir * (o.rotStep * 2 - o.rotStep * p)}deg) scale(${1 - o.scaleStep * 2 + o.scaleStep * p})`;
          nn.style.opacity = "1";
        } else {
          const ntx = -dir * o.peek * (1 - p);
          nn.style.transform = `translateX(${ntx * (1 - qq) + -dir * o.peek * qq}px) rotate(${-dir * (o.rotStep * 2 - o.rotStep * qq)}deg) scale(${1 - o.scaleStep * 2.5 + o.scaleStep * 1.5 * qq})`;
          nn.style.opacity = String(Math.min(1, qq / .18) * .55 + .45 * qq);
        }
        nn.style.zIndex = dir < 0 ? 98 : 38;
      }
      const old2 = cards[cur + dir];
      if (old2) {
        const newCur = dir < 0 ? Math.min(cur + 1, cards.length - 1) : Math.max(cur - 1, 0);
        const [L2, R2] = this._lr(newCur);
        const oi = cur + dir;
        const stays = oi < newCur ? newCur - oi <= L2 : oi - newCur <= R2;
        if (!stays) {
          const eq = 1 - (1 - qq) * (1 - qq);
          old2.style.transform = `translateX(${dir * o.peek * (1 - eq) + cx * eq}px) rotate(${dir * o.rotStep}deg) scale(${1 - o.scaleStep - o.scaleStep * 1.5 * qq})`;
          old2.style.opacity = String(1 - (Math.min(1, qq / .18) * .55 + .45 * qq));
        } else {
          old2.style.transform = `translateX(${dir * (o.peek + o.peekStep * p)}px) rotate(${dir * (o.rotStep + o.rotStep * p)}deg) scale(${1 - o.scaleStep - o.scaleStep * p})`;
        }
      }
    }
    _finish(dir, fromP) {
      if (this._anim) cancelAnimationFrame(this._anim);
      this._animDir = dir;
      const dur = Math.max(140, (1 - fromP) * 340);
      const t0 = performance.now();
      const step = now => {
        const k = Math.min(1, (now - t0) / dur);
        this._scrub(dir, fromP + (1 - fromP) * (1 - Math.pow(1 - k, 2)));
        if (k < 1) {
          this._anim = requestAnimationFrame(step);
          return;
        }
        this._anim = null;
        this._animDir = 0;
        const n = this.cards.length;
        this.cur = dir < 0 ? Math.min(this.cur + 1, n - 1) : Math.max(this.cur - 1, 0);
        this._apply();
        requestAnimationFrame(() => this.cards.forEach(c => {
          c.style.transition = "";
        }));
        if (this.opt.onChange) this.opt.onChange(this.cur);
      };
      this._anim = requestAnimationFrame(step);
    }
    _release(dx, D, vel) {
      const dir = dx < 0 ? -1 : 1;
      const p = this._progress(dx, D);
      const can = dir < 0 ? this.cur < this.cards.length - 1 : this.cur > 0;
      const fling = Math.abs(vel || 0) > this.opt.flingVel && Math.sign(vel || 0) === Math.sign(dx) && p > .04;
      if (can && (p > .5 || fling)) {
        this._finish(dir, p);
        return;
      }
      this.cards.forEach(c => {
        c.style.transition = "";
      });
      this._apply();
    }
    _bindGesture() {
      const st = this.stage;
      let sx = null, sy = 0, dragging = false, swiped = false, lastX = 0, lastT = 0, vel = 0;
      st.addEventListener("pointerdown", e => {
        sx = e.clientX;
        sy = e.clientY;
        lastX = sx;
        lastT = e.timeStamp;
        vel = 0;
        dragging = false;
        swiped = false;
        st.setPointerCapture(e.pointerId);
      });
      st.addEventListener("pointermove", e => {
        if (sx === null) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (e.timeStamp > lastT) vel = .7 * ((e.clientX - lastX) / (e.timeStamp - lastT)) + .3 * vel;
        lastX = e.clientX;
        lastT = e.timeStamp;
        if (!dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) dragging = true;
        if (dragging) {
          e.preventDefault();
          if (this._anim) {
            cancelAnimationFrame(this._anim);
            this._anim = null;
            if (this._animDir) {
              const n = this.cards.length;
              this.cur = this._animDir < 0 ? Math.min(this.cur + 1, n - 1) : Math.max(this.cur - 1, 0);
              this._animDir = 0;
            }
          }
          this._scrub(dx < 0 ? -1 : 1, this._progress(dx, sx));
        }
      });
      const up = e => {
        if (sx === null) return;
        const dx = e.clientX - sx, D = sx;
        sx = null;
        if (dragging) {
          swiped = true;
          this._release(dx, D, vel);
          dragging = false;
        }
      };
      st.addEventListener("pointerup", up);
      st.addEventListener("pointercancel", () => {
        if (dragging) {
          this._release(0);
          dragging = false;
        }
        sx = null;
      });
      st.addEventListener("click", () => {
        if (swiped) {
          swiped = false;
          return;
        }
        if (this.opt.onTap) this.opt.onTap(this.cur);
      });
      st.style.touchAction = "pan-y";
    }
    get index() {
      return this.cur;
    }
    goto(i) {
      i = Math.max(0, Math.min(this.cards.length - 1, i));
      if (i === this.cur) return;
      this._finish(i > this.cur ? -1 : 1, 0);
      if (Math.abs(i - this.cur) > 1) {
        cancelAnimationFrame(this._anim);
        this._anim = null;
        this._animDir = 0;
        this.cur = i;
        this.cards.forEach(c => {
          c.style.transition = "";
        });
        this._apply();
        if (this.opt.onChange) this.opt.onChange(this.cur);
      }
    }
    next() {
      if (this.cur < this.cards.length - 1) this._finish(-1, 0);
    }
    prev() {
      if (this.cur > 0) this._finish(1, 0);
    }
    destroy() {
      if (this._anim) cancelAnimationFrame(this._anim);
      this.stage.remove();
    }
  }
  if (typeof module !== "undefined" && module.exports) module.exports = PhotoStack; else global.PhotoStack = PhotoStack;
})(typeof window !== "undefined" ? window : this);