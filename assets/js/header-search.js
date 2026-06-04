/**
 * Header search: opens overlay, validates min length, navigates to /search?q=…
 * Requires jQuery (loaded before this script, both defer).
 */
(function ($) {
  'use strict';

  var MIN_Q = 2;

  function openOverlay($root) {
    $root.prop('hidden', false);
    $root.attr('aria-hidden', 'false');
    $('#header-search-trigger').attr('aria-expanded', 'true');
    $('body').addClass('header-search-open');
    setTimeout(function () {
      $('#header-search-q').trigger('focus');
    }, 50);
  }

  function closeOverlay($root) {
    $root.prop('hidden', true);
    $root.attr('aria-hidden', 'true');
    $('#header-search-trigger').attr('aria-expanded', 'false');
    $('body').removeClass('header-search-open');
    $('#header-search-q').val('');
    $('#header-search-hint').prop('hidden', true).text('');
  }

  $(function () {
    var $overlay = $('#header-search-overlay');
    if (!$overlay.length) return;

    var baseUrl = ($overlay.data('search-url') || '/search').toString().replace(/\/?$/, '');
    var minLen = parseInt($overlay.data('search-min'), 10);
    if (!isNaN(minLen) && minLen > 0) MIN_Q = minLen;

    var $dialog = $overlay.find('.header-search-dialog');
    var $hint = $('#header-search-hint');

    $('#header-search-trigger').on('click', function () {
      if ($overlay.prop('hidden')) {
        openOverlay($overlay);
      } else {
        closeOverlay($overlay);
      }
    });

    $overlay.on('click', '.header-search-backdrop', function () {
      closeOverlay($overlay);
    });

    $dialog.on('click', function (e) {
      e.stopPropagation();
    });

    $('#header-search-close').on('click', function () {
      closeOverlay($overlay);
    });

    $(document).on('keydown', function (e) {
      if (e.key === 'Escape' && !$overlay.prop('hidden')) {
        closeOverlay($overlay);
        $('#header-search-trigger').trigger('focus');
      }
    });

    $('#header-search-form').on('submit', function (e) {
      var q = $.trim($('#header-search-q').val());
      if (q.length < MIN_Q) {
        e.preventDefault();
        $hint
          .text('Enter at least ' + MIN_Q + ' characters.')
          .prop('hidden', false);
        return;
      }
      e.preventDefault();
      window.location.href = baseUrl + '?q=' + encodeURIComponent(q);
    });
  });
})(window.jQuery);
