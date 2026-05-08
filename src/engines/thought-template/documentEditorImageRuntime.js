export function buildDocumentEditorImageRuntime() {
  return `
      function imagePayloadFromFigure(figure) {
        if (!figure) return null;
        var image = figure.querySelector("img");
        var src = figure.getAttribute("data-src") || image?.getAttribute("src") || "";
        var displaySrc = image?.getAttribute("src") || src;
        var imageBlocks = Array.prototype.slice.call(editor.querySelectorAll(".image-block"));
        var imageIndex = imageBlocks.indexOf(figure);
        var range = getMarkdownRangeForBlock(figure);
        var raw = range?.raw || "![](" + src + ")";
        return {
          uri: src,
          displayUri: displaySrc,
          raw: raw,
          globalStart: range ? range.globalStart : null,
          globalEnd: range ? range.globalEnd : null,
          imageIndex: imageIndex >= 0 ? imageIndex : null,
        };
      }

      function postImageEvent(type, figure) {
        var payload = imagePayloadFromFigure(figure);
        if (payload) post(type, payload);
      }

      function blurEditorForImageModal() {
        try {
          if (document.activeElement && document.activeElement.blur) {
            document.activeElement.blur();
          }
          if (editor && editor.blur) editor.blur();
        } catch (error) {
          // Best-effort only: host still dismisses the native keyboard before showing UI.
        }
      }

      var imageLongPressTimer = null;
      var imageLongPressFigure = null;
      var imageLongPressFired = false;
      var imageLongPressStart = null;

      function clearImageLongPressTimer() {
        if (imageLongPressTimer) clearTimeout(imageLongPressTimer);
        imageLongPressTimer = null;
        imageLongPressStart = null;
        if (!imageLongPressFired) imageLongPressFigure = null;
      }

      function imageTouchPoint(event) {
        var touch = event.touches && event.touches[0] ? event.touches[0] : event;
        return { x: touch.clientX || 0, y: touch.clientY || 0 };
      }

      function resetImageLongPressStateSoon() {
        setTimeout(function () {
          imageLongPressFired = false;
          imageLongPressFigure = null;
        }, 800);
      }

      function handleImageClick(event) {
        var figure = event.target.closest && event.target.closest(".image-block");
        if (!figure) return false;
        event.preventDefault();
        event.stopPropagation();
        if (imageLongPressFired && figure === imageLongPressFigure) {
          imageLongPressFired = false;
          imageLongPressFigure = null;
          return true;
        }
        blurEditorForImageModal();
        postImageEvent("imagePressed", figure);
        return true;
      }

      function bindImageLongPressEvents() {
        editor.addEventListener("touchstart", function (event) {
          var figure = event.target.closest && event.target.closest(".image-block");
          if (!figure) return;
          clearImageLongPressTimer();
          imageLongPressFired = false;
          imageLongPressFigure = figure;
          imageLongPressStart = imageTouchPoint(event);
          imageLongPressTimer = setTimeout(function () {
            imageLongPressTimer = null;
            imageLongPressFired = true;
            blurEditorForImageModal();
            postImageEvent("imageLongPressed", imageLongPressFigure);
            resetImageLongPressStateSoon();
          }, 520);
        }, true);

        editor.addEventListener("touchmove", function (event) {
          if (!imageLongPressTimer || !imageLongPressStart) return;
          var point = imageTouchPoint(event);
          if (Math.abs(point.x - imageLongPressStart.x) > 12 || Math.abs(point.y - imageLongPressStart.y) > 12) {
            clearImageLongPressTimer();
          }
        }, true);

        ["touchend", "touchcancel"].forEach(function (eventName) {
          editor.addEventListener(eventName, clearImageLongPressTimer, true);
        });

        editor.addEventListener("contextmenu", function (event) {
          var figure = event.target.closest && event.target.closest(".image-block");
          if (!figure) return;
          event.preventDefault();
          event.stopPropagation();
          imageLongPressFired = true;
          imageLongPressFigure = figure;
          blurEditorForImageModal();
          postImageEvent("imageLongPressed", figure);
          resetImageLongPressStateSoon();
        });
      }
`;
}
