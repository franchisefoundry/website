// Franchise Foundry v2: shared page behaviour. Every page reads fine without it.
(function () {
  'use strict'
  var $ = function (s, r) { return (r || document).querySelector(s) }
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)) }

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn) }

  ready(function () {
    // Header: "Find a franchise" mega menu and the small-screen menu
    var head = $('[data-header]')
    if (head) {
      var megaBtn = $('.mega-btn', head), mega = $('#mega', head), menuBtn = $('.menu-btn', head)
      var setMega = function (open) { if (!megaBtn) return; megaBtn.setAttribute('aria-expanded', String(open)); mega.hidden = !open }
      // In the small-screen menu it opens under its own row, not below the whole list
      if (megaBtn) {
        var small = window.matchMedia('(max-width: 1080px)')
        var place = function () { if (small.matches) megaBtn.after(mega); else head.appendChild(mega) }
        place()
        if (small.addEventListener) small.addEventListener('change', place)
      }
      if (megaBtn) megaBtn.addEventListener('click', function () { setMega(mega.hidden) })
      menuBtn.addEventListener('click', function () {
        var open = !head.classList.contains('open')
        head.classList.toggle('open', open)
        menuBtn.setAttribute('aria-expanded', String(open))
        menuBtn.textContent = open ? 'Close' : 'Menu'
        if (!open) setMega(false)
      })
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !mega || mega.hidden) return
        setMega(false); megaBtn.focus()
      })
      document.addEventListener('click', function (e) { if (!head.contains(e.target)) setMega(false) })
    }

    // Phones: the bottom bar steps aside while the same button or a form is on screen
    var bar = $('.m-bar a')
    if (bar && 'IntersectionObserver' in window) {
      var seen = [], words = function (a) { return a.textContent.replace(/[^a-z ]/gi, '').trim() }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          seen = seen.filter(function (x) { return x !== e.target })
          if (e.isIntersecting) seen.push(e.target)
        })
        document.body.classList.toggle('bar-off', seen.length > 0)
      })
      $$('main form').concat($$('main a').filter(function (a) { return a !== bar && (a.href === bar.href || words(a) === words(bar)) })).forEach(function (el) { io.observe(el) })
    }

    // Phones: a tap outside the open menu, or Escape, closes it
    if (head) {
      var shut = function (refocus) {
        if (!head.classList.contains('open')) return
        head.classList.remove('open')
        menuBtn.setAttribute('aria-expanded', 'false')
        menuBtn.textContent = 'Menu'
        if (refocus) menuBtn.focus()
      }
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(true) })
      document.addEventListener('click', function (e) { if (!head.contains(e.target)) shut(false) })
    }

    // Footer columns and guide contents: folded on phones, open above
    var phone = window.matchMedia('(max-width: 720px)')
    var syncFolds = function () {
      $$('details[data-m-fold]').forEach(function (d) { d.open = !phone.matches })
      // Footer columns only fold on phones, so keep them out of the tab order above that
      $$('.site-f summary').forEach(function (s) { s.tabIndex = phone.matches ? 0 : -1 })
    }
    syncFolds()
    if (phone.addEventListener) phone.addEventListener('change', syncFolds)

    // FAQ accordions: one open at a time, the first open to start. On phones they all start
    // closed and open on their own, so the row you tapped doesn't jump
    $$('[data-faq]').forEach(function (faq) {
      var items = $$('[data-q]', faq)
      var set = function (btn, open) { btn.setAttribute('aria-expanded', String(open)); btn.nextElementSibling.hidden = !open }
      items.forEach(function (btn, i) {
        btn.id = btn.id || 'q-' + Math.random().toString(36).slice(2, 8)
        btn.nextElementSibling.setAttribute('aria-labelledby', btn.id)
        set(btn, i === 0 && !phone.matches)
        btn.addEventListener('click', function () {
          var open = btn.getAttribute('aria-expanded') !== 'true'
          if (!phone.matches) items.forEach(function (b) { set(b, false) })
          set(btn, open)
        })
      })
    })

    // Home hero: the dark slab widens while you're over The Foundry side
    var hero = $('[data-hero]')
    if (hero) $$('[data-slab]', hero).forEach(function (el) {
      el.addEventListener('mouseenter', function () { hero.classList.add('wide') })
      el.addEventListener('mouseleave', function () { hero.classList.remove('wide') })
    })

    // Toggle groups: aria-pressed pills (single choice) that filter [data-topic] items
    $$('[data-filter]').forEach(function (group) {
      var target = $(group.getAttribute('data-filter'))
      var count = $(group.getAttribute('data-count'))
      var heading = $(group.getAttribute('data-heading'))
      $$('button', group).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var key = btn.getAttribute('data-key')
          $$('button', group).forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)) })
          var shown = 0
          $$('[data-topic]', target).forEach(function (el) {
            var on = key === 'all' || el.getAttribute('data-topic') === key
            el.hidden = !on; if (on) shown++
          })
          $$('[data-filter-show]').forEach(function (el) { el.hidden = el.getAttribute('data-filter-show').split(' ').indexOf(key) < 0 })
          if (count) count.textContent = shown + ' GUIDES'
          if (heading) heading.textContent = key === 'all' ? 'Latest guides' : btn.textContent
        })
      })
    })

    // Segmented radio groups (role="radio" buttons), optionally swapping a hint or panel
    $$('[data-seg]').forEach(function (group) {
      var radios = $$('[role="radio"]', group)
      var input = group.getAttribute('data-input') && $(group.getAttribute('data-input'))
      var hint = group.getAttribute('data-hint') && $(group.getAttribute('data-hint'))
      var panels = group.getAttribute('data-panels') && $$(group.getAttribute('data-panels'))
      function pick(i, focus) {
        radios.forEach(function (r, j) { r.setAttribute('aria-checked', String(i === j)); r.tabIndex = i === j ? 0 : -1 })
        var r = radios[i]
        if (input) input.value = r.getAttribute('data-value')
        if (hint) hint.placeholder = r.getAttribute('data-hint')
        if (panels) panels.forEach(function (p, j) { p.hidden = j % radios.length !== i })
        if (focus) r.focus()
        group.dispatchEvent(new CustomEvent('seg', { detail: i }))
      }
      radios.forEach(function (r, i) {
        r.addEventListener('click', function () { pick(i) })
        r.addEventListener('keydown', function (e) {
          var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
          if (d) { e.preventDefault(); pick((i + d + radios.length) % radios.length, true) }
        })
      })
      var param = group.getAttribute('data-param') && new URLSearchParams(location.search).get(group.getAttribute('data-param'))
      var start = radios.findIndex(function (r) { return param ? r.getAttribute('data-value') === param : r.getAttribute('aria-checked') === 'true' })
      pick(Math.max(0, start))
    })
  })
})()
