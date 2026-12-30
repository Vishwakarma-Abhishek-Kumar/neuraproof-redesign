# Credits

The film on the home page is drawn in code (three.js); it uses no photographs or stock footage.

## People

The guest, her friend, the bartender and the crowd are avatars from
[Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT License,
Copyright (c) Microsoft Corporation), with their recorded movements. `scripts/people.mjs`
converts them (smaller meshes, WebP textures) into `public/people/`, where the license
is kept beside them (`public/people/LICENSE.txt`).

| Role | Rocketbox avatar |
|---|---|
| Guest | Female_Adult_07 |
| Friend | Male_Adult_04 |
| Bartender | Male_Adult_11 |
| Crowd | Female_Adult_09, Male_Adult_06, Female_Adult_14 |

## Photographs

**Rights to confirm before launch:** `public/images/niles-*.webp` (Where We Are, shown in black and white) was made from a
[photo of the Niles Town sign](https://media-production.lp-cdn.com/media/qdbibsojmb75fpbvy8hq) supplied for the site. Its photographer and license are not known. The photographs below are cleared.

Three more photographs are used: the pour in Our Story (`public/images/cocktail-pour-*`), the three cocktails in
Where Things Break (loaded from Unsplash, as on the current site) and the social card
(`public/brand/og-image.jpg`, made by `scripts/brand-assets.mjs`). These three are from [Unsplash](https://unsplash.com) under the free
[Unsplash License](https://unsplash.com/license) (commercial use allowed, attribution appreciated but not required).
The social card's original lives in `assets-src/photos/` (git-ignored).

| File | Used in | Source |
|---|---|---|
| hero-bartender | Social card | https://unsplash.com/photos/JhfNg-xVuCE |
| cocktail-pour | Our Story, and blurred behind Say Hello (the current site blurs it behind the product section) | https://images.unsplash.com/photo-1470337458703-46ad1756a187 |
| photo-1551024709-8f23befc6f87 | Where Things Break (also on the current site) | https://images.unsplash.com/photo-1551024709-8f23befc6f87 |

The bar table in Fits Your Room (`public/images/bar-table-*`) was drawn in code for this site.

Product imagery (`public/product/apple-bottom-beets.jpg`, `beet-shrub.png`) and all logo files are NeuraProof’s own,
copied from the current site’s repository.
