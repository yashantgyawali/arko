"use client";

import { useEffect } from "react";

const HOST_ID = "arko-icon-sprite";
let started = false;

/**
 * Puts the icon sprite into the page, once.
 *
 * <use href="/title-icons.svg#pig"> — a reference into another file — is the
 * obvious way to do this and it does not survive contact with React. Chrome
 * resolves an external reference when the href attribute changes on an
 * element that is already in the document; React sets attributes before it
 * attaches anything, so the drawing is fetched and then never drawn. Same
 * markup written by the HTML parser works, which is a difficult half hour to
 * get back.
 *
 * So the file is fetched once and dropped into the body hidden, and every
 * icon points at #pig in the page it is already in. Internal references have
 * none of that trouble, and the sprite still costs one cached request rather
 * than seventy kilobytes of bundle.
 */
export function IconSprite() {
  useEffect(() => {
    if (started || document.getElementById(HOST_ID)) return;
    started = true;
    fetch("/title-icons.svg")
      .then((res) => (res.ok ? res.text() : null))
      .then((markup) => {
        if (!markup || document.getElementById(HOST_ID)) return;
        const host = document.createElement("div");
        host.id = HOST_ID;
        host.setAttribute("aria-hidden", "true");
        host.style.display = "none";
        // Our own static asset, with nothing of anyone's in it.
        host.innerHTML = markup;
        document.body.appendChild(host);
      })
      .catch(() => {
        // No icons is a quiet loss. Every award still has its name and the
        // person winning it.
        started = false;
      });
  }, []);
  return null;
}
