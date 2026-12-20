/**
 * Sets up Justified Gallery.
 */
if (!!$.prototype.justifiedGallery) {
  var options = {
    rowHeight: 140,
    margins: 4,
    lastRow: "justify"
  };
  $(".article-gallery").justifiedGallery(options);
}

$(document).ready(function() {

  if ($("#header-post").length) {
    var menu = $("#header-post #menu");
    var menuIcon = $("#menu-icon, #menu-icon-tablet");
    var wide = window.matchMedia("(min-width: 1440px)");
    var toc = menu.find("#toc")[0];
    var lastScrolled;
    var syncToc = toc && setupToc(toc);

    function setMenu(open) {
      menu.toggleClass("is-open", open);
      menuIcon.toggleClass("active", open).attr("aria-expanded", String(open));
      if (open && syncToc) syncToc();
    }

    function syncMenuLayout() {
      syncShortcuts();
      setMenu(wide.matches);
    }
    syncMenuLayout();
    wide.addEventListener("change", syncMenuLayout);

    menuIcon.click(function() {
      setMenu(!menu.hasClass("is-open"));
      return false;
    });

    menu.on("click", "#toc a", function() {
      if (!wide.matches) setMenu(false);
    });

    // Keep the tablet menu reachable alongside the back-to-top shortcut.
    function syncShortcuts(event) {
      var scrolled = document.documentElement.scrollTop > 100;
      if (event && scrolled === lastScrolled) return;
      lastScrolled = scrolled;
      menu.children("#nav").toggle(wide.matches || !scrolled || !toc);
      $("#top-icon-tablet").toggle(scrolled);
    }
    $(window).on("scroll", syncShortcuts);

    function setupToc(toc, mobile) {
      var entries = [];
      toc.querySelectorAll('.toc-link[href^="#"]').forEach(function(link) {
        var heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
        if (heading) entries.push({ link, heading, chapter: link.closest(".toc > li") });
      });
      if (!entries.length) return;

      // Fold only the first level. Each chapter keeps its full hierarchy.
      var toggles = new Map();
      var current;
      var marked;
      function mark(link) {
        if (marked === link) return;
        if (marked) marked.removeAttribute("aria-current");
        marked = link;
        marked.setAttribute("aria-current", "location");
      }
      function expand(chapter, open) {
        var button = toggles.get(chapter);
        if (!button) return;
        button.setAttribute("aria-expanded", String(open));
        chapter.querySelector(".toc-child").hidden = !open;
      }
      if (entries.length > 15) {
        toc.querySelectorAll(".toc > li > .toc-child").forEach(function(list) {
          var chapter = list.parentElement;
          var link = chapter.querySelector(".toc-link");
          var button = document.createElement("button");
          button.type = "button";
          button.className = "toc-toggle";
          button.setAttribute("aria-label", link.textContent.trim());
          button.addEventListener("click", function() {
            expand(chapter, list.hidden);
            // Keep the reading position visible even when its chapter is folded.
            if (current && current.chapter === chapter) mark(list.hidden ? link : current.link);
          });
          chapter.insertBefore(button, link);
          toggles.set(chapter, button);
          expand(chapter, false);
        });
      }

      function update(force) {
        if (mobile ? toc.hidden : !menu.hasClass("is-open")) return;
        // Find the last heading past the article's anchor offset, even after a jump.
        var low = 0;
        var high = entries.length;
        while (low + 1 < high) {
          var mid = Math.floor((low + high) / 2);
          if (entries[mid].heading.getBoundingClientRect().top <= 40) low = mid;
          else high = mid;
        }
        var root = document.documentElement;
        var atEnd = root.scrollTop > 0 && root.scrollTop + root.clientHeight >= root.scrollHeight - 1;
        var next = atEnd ? entries[entries.length - 1] : entries[low];
        if (next === current && !force) return;
        if (current && current.chapter !== next.chapter) expand(current.chapter, false);
        current = next;
        mark(current.link);
        expand(current.chapter, true);

        // Scroll only the outline, never the page or the reader's focus.
        var panel = mobile || wide.matches ? toc : menu[0];
        var bounds = panel.getBoundingClientRect();
        var row = current.link.getBoundingClientRect();
        if (row.top < bounds.top || row.bottom > bounds.bottom) {
          panel.scrollTop += row.top - bounds.top - (bounds.height - row.height) / 2;
        }
      }

      // The phone outline is synchronized on open. Its own scrolling must
      // never trigger an automatic jump back to the current heading.
      if (mobile) return function() { update(true); };

      var pending = false;
      function schedule() {
        if (pending || !menu.hasClass("is-open")) return;
        pending = true;
        requestAnimationFrame(function() {
          pending = false;
          update(false);
        });
      }
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", function() { update(true); });
      var article = document.querySelector("article.post");
      if (article && window.ResizeObserver) new ResizeObserver(schedule).observe(article);
      return function() { update(true); };
    }

    var footer = document.getElementById("footer-post");
    if (!footer) return;
    var phone = window.matchMedia("(max-width: 499px)");
    var lastScrollTop = window.scrollY;
    var activeButton;
    var syncMobileToc;

    function closePanel() {
      if (!activeButton) return;
      document.getElementById(activeButton.getAttribute("aria-controls")).hidden = true;
      activeButton.setAttribute("aria-expanded", "false");
      activeButton = null;
    }

    footer.querySelectorAll("#actions-footer button[aria-controls]").forEach(function(button) {
      var panel = document.getElementById(button.getAttribute("aria-controls"));
      button.addEventListener("click", function() {
        var opening = panel.hidden;
        closePanel();
        if (!opening) return;
        activeButton = button;
        panel.hidden = false;
        button.setAttribute("aria-expanded", "true");
        if (panel.id === "toc-footer") {
          if (!syncMobileToc) syncMobileToc = setupToc(panel, true);
          if (syncMobileToc) syncMobileToc();
        }
      });
    });

    document.addEventListener("click", function(event) {
      if (!activeButton) return;
      if (!footer.contains(event.target) || event.target.closest("a")) closePanel();
    });
    document.addEventListener("keydown", function(event) {
      if (event.key === "Escape" && activeButton) {
        activeButton.focus();
        closePanel();
      }
    });

    function resetFooter() {
      closePanel();
      lastScrollTop = window.scrollY;
      footer.hidden = false;
      $("#actions-footer > #top").toggle(lastScrollTop > 100);
    }
    resetFooter();
    phone.addEventListener("change", resetFooter);
    window.addEventListener("scroll", function() {
      if (!phone.matches) return;
      var top = Math.max(0, window.scrollY);
      if (top === lastScrollTop) return;
      closePanel();
      footer.hidden = top > lastScrollTop;
      lastScrollTop = top;
      $("#actions-footer > #top").toggle(top > 100);
    }, { passive: true });
  }
});
