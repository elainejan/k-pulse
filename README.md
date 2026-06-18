# K-Pulse Directory (Firebase)

Interactive Korean idol profile browser inspired by [Kprofiles](https://kprofiles.com/) — with a modern UI, dedicated member pages, and Firebase Firestore storage.

## Features

- **2,000+ profiles** imported from official Kprofiles lists
- **Categories:** Girl Groups, Boy Groups, Co-ed, Duos, Bands, Female Solo, Male Solo
- **Kpopping CDN images** for groups and members ([kpopping.com](https://kpopping.com/))
- **List profiles** for the full Kprofiles catalog (searchable, with Kprofiles links)
- **Dedicated member pages** (`member.html`) with large photos
- **Pagination** for smooth browsing across large result sets
- **Firebase Firestore** integration with auto-upgrade when the catalog version changes

## Data sources

| Category | Kprofiles list |
|----------|----------------|
| Girl Groups | [k-pop-girl-groups](https://kprofiles.com/k-pop-girl-groups/) |
| Boy Groups | [k-pop-boy-groups](https://kprofiles.com/k-pop-boy-groups/) |
| Co-ed | [co-ed-groups-profiles](https://kprofiles.com/co-ed-groups-profiles/) |
| Duos | [kpop-duets-profiles](https://kprofiles.com/kpop-duets-profiles/) |
| Female Solo | [kpop-female-solo-singers](https://kprofiles.com/kpop-female-solo-singers/) |
| Male Solo | [kpop-male-solo-singers](https://kprofiles.com/kpop-male-solo-singers/) |

## Setup

1. Create a Firebase project and enable **Firestore**.
2. Copy your web config into `firebase-config.js`.
3. Run the local server:

```bash
node serve.js
```

4. Open [http://localhost:5500](http://localhost:5500)
5. Click **Sync to Firebase** to save **featured groups** (full member profiles) to the `groups` collection. The complete 2,000+ catalog always loads locally for speed.

## Refresh Kpopping images

To re-download image URLs from [kpopping.com](https://kpopping.com/):

```bash
node scripts/fetch-kpopping-images.mjs
```

This updates `kpopping-images.json` with verified featured-group photos and CDN URLs for the full catalog.

## Rebuild catalog from Kprofiles lists

If Kprofiles updates their lists, re-download and rebuild:

```bash
node scripts/build-catalog.mjs
```

This reads parsed list files and regenerates `catalog-generated.json`.

## Member pages

```
member.html?group=bts&member=rm
member.html?group=iu&member=iu
```

## Notes

- The full Kprofiles catalog (~2,000 profiles) loads **locally** — Firebase no longer downloads every document (that caused timeouts).
- **Sync to Firebase** saves ~40 featured groups with full member info to the `groups` collection in Firestore.
- Member pages load from Firebase first, then fall back to local data.
