# Adding build examples

1. Add a poster or render image to `images/`, for example `images/grip-machine-example.png`.
2. Add an entry to `builds-data.js`:

   ```js
   {
       title: "Grip machine",
       description: "Short build description.",
       poster: "images/grip-machine-example.png",
       images: [
           "images/grip-machine-example.png",
           "images/grip-machine-detail.png"
       ],
       alt: "Grip machine mock-up",
       requestType: "Strongman",
       requestItem: "Grip machine"
   }
   ```

   `images` is optional. When supplied, its image paths appear in a gallery; otherwise the gallery uses the single `poster` image.

Keep images reasonably sized for fast loading. The build image should be owned or licensed for use on this site.
