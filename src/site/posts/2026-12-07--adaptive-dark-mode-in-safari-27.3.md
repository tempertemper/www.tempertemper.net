---
title: Adaptive Dark Mode in Safari 27.3
intro: It looks like Apple is not too far from releasing Safari 27.3, and with it will come Adaptive Dark Mode, a feature I'm quite excited about.
date: 2026-12-07
tags:
    - CSS
    - HTML
---

Apple is about to release Safari 27.3 (likely at some point this month), and with it comes a feature I've been using a [third-party extension](https://getnoir.app) to get the same effect for years: Adaptive Dark Mode.

Their ['Introducing' page](https://webkit.org/blog/18541/introducing-adaptive-dark-mode/) says this:

> Almost 40% of web page loads are from users in dark mode, and yet only 10% of page loads support it … Adaptive Dark Mode is designed to close that gap, providing a consistent dark experience across the web.

I had no idea the numbers were as high as that, but I do know that I'm one of the 40%.

I wrote about [implementing Dark Mode with `light-dark()`](/blog/using-light-dark-without-getting-caught-out) a while back so when I read about Adaptive Dark Mode, the first thing on my mind was if my code would be detected safely.

Here's what it looks like:

```css
@supports (color: light-dark(black, white)) {
  :root {
    color-scheme: light dark;
  }
}
```

My fear was that I would need to go back to using `<meta name="color-scheme" content="light dark">`, which would mean my solution for people whose browser understands `color-scheme` but not `light-dark()` would be out the window.

Thankfully it's not; it works nicely. Safari recognises `:root { color-scheme: light dark }`, and the `@supports` wrapper doesn't affect that.

Sites like my bare-bones [HTML Playground](https://playground.tempertemper.net/) that use the `<meta>` tag in the HTML are also a-okay. And if you use a `prefers-color-scheme` media query to give your site a dark background and light text, Safari should leave that alone too.

It sounds like HTML or CSS is the way to do it though, so if you're using JavaScript to add it after the page's first render you might end up in a tangle.

One last thing to mention is that it's an off-by-default feature and has to be enabled (via a 'Try' prompt, or in Safari's Settings). I wonder if, as it gets used in the wild and Apple iron out bugs that are reported, it'll be turned on for everyone using Dark Mode.
