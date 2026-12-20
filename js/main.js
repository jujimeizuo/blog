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

    function setupToc(toc) {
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
        if (!menu.hasClass("is-open")) return;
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
        var panel = wide.matches ? toc : menu[0];
        var bounds = panel.getBoundingClientRect();
        var row = current.link.getBoundingClientRect();
        if (row.top < bounds.top || row.bottom > bounds.bottom) {
          panel.scrollTop += row.top - bounds.top - (bounds.height - row.height) / 2;
        }
      }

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

    /**
     * Show mobile navigation menu after scrolling upwards,
     * hide it again after scrolling downwards.
     */
    if ($( "#footer-post").length) {
      var lastScrollTop = 0;
      $(window).on("scroll", function() {
        var topDistance = $(window).scrollTop();

        if (topDistance > lastScrollTop){
          // downscroll -> show menu
          $("#footer-post").hide();
        } else {
          // upscroll -> hide menu
          $("#footer-post").show();
        }
        lastScrollTop = topDistance;

        // close all submenu"s on scroll
        $("#nav-footer").hide();
        $("#toc-footer").hide();
        $("#share-footer").hide();

        // show a "navigation" icon when close to the top of the page, 
        // otherwise show a "scroll to the top" icon
        if (topDistance < 50) {
          $("#actions-footer > #top").hide();
        } else if (topDistance > 100) {
          $("#actions-footer > #top").show();
        }
      });
    }
  }
});
