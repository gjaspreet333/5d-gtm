# 5D GTM: Five Degrees Partner Atlas

An interactive map for planning Five Degrees (5D) in-person **Activation Weeks** across Latin America and the US. It shows where 5D launches, which communities, creators, spaces and companies to partner with, and how to get in. It also lets the team sketch new partners and plans right on the map.

![Five Degrees Partner Atlas](thumb.png)

## What's inside

- **Explore**: the Americas rollout (US launch, then five LatAm waves) and a district-level São Paulo map of partners, with verified vs. to-check status and sources.
- **Connect**: warm paths into target sponsors (HostGator, Oracle, AWS, Itaú) through known links.
- **Plan**: an Activation Week builder (Container Mixer, Tester Workshop, Demo Day) with venues, co-hosts, sponsors and Forward Deployed IRL Engineers. Each plan is encoded in a shareable URL hash.
- **Canvas**: a tldraw/Excalidraw-style sketch layer pinned to real places:
  - pins, sticky notes, freehand ink, arrows, zones, text, images and a laser pointer
  - undo/redo, grouping, resize and rotate, and Layers with drag-to-reorder
  - **Make it real** turns sketches into data: pins become partners, arrows become suggested connections, zones become ad geofences or event areas, and notes attach to partners
- **Present**: a four-stop story mode for sponsors.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The app: layout, map rendering, Explore / Connect / Plan / Present, intro animation |
| `canvas.js` | Canvas mode: sketch tools, hand-drawn rendering, Make it real, shared board, comments, images, exports |
| `data.js` | Rollout stages, cities, partners (with sources), links, the HostGator tour and the Activation Week template |
| `geo.js` | Simplified country outlines (Natural Earth via world-atlas) and central São Paulo districts (GeoSampa) |
| `thumb.png` | Preview image |

No build step and no dependencies: plain HTML, CSS and JavaScript.

## Run it locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Running inside Claude vs. on its own

The Atlas was built as a Claude artifact. Inside Claude, it uses platform features for:

- the shared sketch board (database)
- live cursors and Follow
- names
- comments pinned to sketches
- image uploads
- voice notes
- exports
- "Ask Claude" suggestions

Hosted anywhere else, it still works fully as a single-person tool. Sketches are then saved in the browser's local storage, and the team-only features stay hidden.

## Data notes

Partner entries carry a status (`v` verified, `s` suggested, `c` to check) and a public source link where one was found. Entries marked "to check" have not been confirmed yet.
