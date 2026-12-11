# Mequon Ave house model

A walkable 3D model of an 1890 house in Cedarburg, WI, built with three.js, at `/mequon-ave/` (the site's home page redirects there). It shows the house as it is and a set of renovation ideas: detached garages, a mudroom addition, yard and driveway layouts.

Models of four other houses that were considered used to live here too (Harrison Ave, Creekside Ln, Hamilton Rd, Susan Ln). They were removed in December 2026 and remain in the git history.

## Open it

The page loads its code as JavaScript modules, so it needs a web server (opening `index.html` directly won't work). `serve.py` turns off browser caching so edits always show up:

```bash
cd ~/Documents/Projects/housing/hamilton_ave && python3 serve.py
```

Then open http://localhost:8742/mequon-ave/.

## What's where

- `mequon-ave/js/data.js`: the house from the builder's plans (walls, doors and windows, rooms, stairs) and the lot.
- `mequon-ave/js/build.js`: turns the data into walls, floors, stairs, railings, roofs and trim; door mechanics.
- `mequon-ave/js/furnish.js`: kitchen, baths, lights and the staged furniture.
- `mequon-ave/js/reno.js`: the renovation options.
- `mequon-ave/js/site.js`, `terrain.js`: lawn, driveway, trees, neighbors and the ground's slope.
- `mequon-ave/js/app.js`, `render.js`, `edit.js`, `themes.js`: viewer, walk mode, lighting, point-and-click edits, style presets.
- `models/`: furniture models, not in git (deployed with the site).

Assumptions are listed in the app under "How this model was made".

## The house

An 1890 house in Cedarburg (3 bed, 2 bath, 66 x 132 ft lot), at `/mequon-ave/`. The house follows the builder's floor plans (dimensions, partitions, doors, windows); the lot comes from the county parcel, its placement from the listing aerial, and everything the plans leave out from photos taken on site. Plan coordinates are feet (x east toward the street, y south, origin at the lot's rear north corner).

Renovation options (`mequon-ave/js/reno.js`):

- Three detached 3-car garages with a rec room above, styled after the house (fish-scale shingles, dentil band, burgundy sashes): A faces east at the end of the drive, B faces south along the north line, C is a compact south-facing one in the rear corner. Each replaces the existing garage and brings its own apron.
- A mudroom addition where the rear deck is, opening into the laundry.
- A covered breezeway from the garage to the mudroom, optionally with a footbridge from the rec room to the office.
- Three back yard plans (fire pit with a Solo Stove and Adirondack chairs, play area, dining pergola, raised beds) that rearrange to fit whichever garage is picked, and a front garden.
