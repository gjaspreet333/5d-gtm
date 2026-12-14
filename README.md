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

## Notes

### 5D Activation Week

**1 free "Container Event" / Mixer (3–5 hours)**

- People get merch, a book and food, and network
- Onboarded to 5D.app with a Speed-Matching Session (handshake activation)
- Free food and drink

**1 paid Tester Workshop (10–15 hours, 1 day)**

- Paid workshops
- Credits
- Paid membership to 5D

**1 Demo Day (10–15 hours, 1 day)**

- Presentations
- Awards
- Mixer and live performances

### Activation cities

**Mexico**

- Mexico City
- Monterrey
- Guadalajara
- Querétaro
- Puebla
- Mérida
- Cancún / Playa del Carmen / Tulum
- Tijuana
- León
- Puerto Vallarta / San Miguel de Allende

**Brazil**

- São Paulo
- Rio de Janeiro
- Curitiba
- Belo Horizonte
- Porto Alegre
- Florianópolis
- Brasília
- Campinas
- Recife
- Joinville

### Brazil partners

**Communities**

- [Amigux](https://amigux.com.br/)
- Zero Onze Startups: [site](https://zeroonzestartups.com.br/), [Instagram](https://www.instagram.com/zeroonze.startups)
- HumaSynk: [site](http://humasynk.com/), [LinkedIn](https://www.linkedin.com/company/humasynk/)
- [Leitura.dev](https://www.instagram.com/leitura.dev)
- [Wo Hackers](https://www.instagram.com/wo.hackers)
- [Hack Brasil](https://hackbrasil.com/)
- [Tech In Rio](https://techinrio.com.br)
- [PHPeste](https://phpmaranhao.com.br/phpeste/)
- [MaraValley](https://www.maravalley.rio/)
- 99jobs + Por Exemplo + TotalPass

**Creators**

- João Rivoli: [Instagram](https://www.instagram.com/joaorivolii)
- [Filipe Lauar](https://www.linkedin.com/in/filipe-lauar/)
- [João Henrique Benedet](https://www.linkedin.com/in/joaohenriquebenedet/)
- [Jackeline Nascimento](https://www.linkedin.com/in/jackelinenascimento/)
- [Joana Raquel de Castro Almeida](https://www.linkedin.com/in/joana-raquel-de-castro-almeida/)
- [Monica H. (HostGator)](https://www.linkedin.com/in/monicamhillman/)
- [Yuki Tanaka](https://www.linkedin.com/in/yt-yukitanaka/)
- [Fernanda Souza](https://www.instagram.com/leitoraincomum)
- [Erica de Paulo](https://www.linkedin.com/in/erica-de-paulo-22165116a/)
- [Carolina Souza](https://www.linkedin.com/in/adv-carolina-souza/)

**Spaces**

- [AWS Builder Loft São Paulo](https://maps.app.goo.gl/fs2nULRnKz684Qa59)
- [Café em Código](https://www.instagram.com/Cafeemcodigo)
- Anhembi Morumbi University
- Cubo Itaú
- [Oracle do Brasil Sistemas](https://maps.app.goo.gl/aqfA6u5VrJDDUvVn9): Rua Dr. José Áureo Bustamante, 455, Chácara Santo Antônio (Zona Sul), São Paulo - SP, 04710-090
- [Claude Haus Brazil](https://maps.app.goo.gl/L7nxyqiYopYqmvfB7) (São Paulo)
- [R. Abílio Soares](https://maps.app.goo.gl/TJRLuFi4iywjmc347) (São Paulo)
- [MaraValley HQ](https://maps.app.goo.gl/C1wGS6uvHoV6hpqGA) (Rio de Janeiro)
- [University Vila Velha](https://maps.app.goo.gl/4jUuJohiL3j666UP8) (Vila Velha)
- [Founder Haus](https://maps.app.goo.gl/pxqBR2GhmPAJ3kA88) (Florianópolis)
- [HUB Goiás, Center of Excellence in Innovative Entrepreneurship](https://maps.app.goo.gl/EsuTuuaT27Tp1Put9) (Goiânia)
- [CEUMA](https://maps.app.goo.gl/aSHTNWvvDMF87o1DA) (São Luís)

### Argentina (Buenos Aires)

- [Taco Factory](https://maps.app.goo.gl/7wPdAfGWrVUJsG8t7) (Mexican food)
- [Usina Coworking](https://maps.app.goo.gl/4RYvsXkogmSaEVQKA)
- [Crecimiento](https://crecimiento.framer.ai/)

### Colombia (Bogotá)

- [Colombia Tech Week](https://colombiatechweek.co/)
- [Capital Live Concerts](https://maps.app.goo.gl/X7asjFxA3mD9Ee1s7)

### About the data

Partner entries in `data.js` carry a status (`v` verified, `s` suggested, `c` to check) and a public source link where one was found. Entries marked "to check" have not been confirmed yet.
