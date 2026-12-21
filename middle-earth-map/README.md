# Middle-earth Map

A React + Tailwind CSS app for exploring an illustrated map of Middle-earth and keeping your own labelled points on it.

## Run it

```bash
npm install
npm run dev
```

## Features

- **Pan & zoom:** drag (or one-finger swipe), mouse wheel or pinch, double-click to zoom in, on-screen arrow and +/− buttons, and the keyboard (arrow keys, `+`/`-`, `0` to fit).
- **Labels:** add, rename inline (double-click or the pencil icon), and delete (with undo). The pin icon assigns or moves a label's point on the map.
- **Temporary pointer:** clicking a label in the list flies the map to it and drops an animated pin that fades after a few seconds.
- **Dark/light UI theme:** dark by default. The toggle changes the interface only, never the map.
- **Your own map:** "Use my own map image" swaps the built-in illustration for any image you have.
- Labels, theme and custom map are saved in `localStorage`.

## About the map

The built-in map is an original SVG illustration that follows Middle-earth's geography. The published Tolkien maps are under copyright, so none of them ships with this app. If you own a copy you can use privately, load it with "Use my own map image". Label points are stored in map units, so the starter labels will need re-placing on a different image.
