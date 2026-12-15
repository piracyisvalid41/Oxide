# Adding build examples

1. Add a poster or render image to `images/`, for example `images/grip-machine-example.png`.
2. Add an entry to `builds-data.js`:

   ```js
   {
       title: "Grip machine",
       description: "Short build description.",
       poster: "images/grip-machine-example.png",
       alt: "Grip machine mock-up",
       requestType: "Strongman",
       requestItem: "Grip machine"
   }
   ```

Keep images reasonably sized for fast loading. The build image should be owned or licensed for use on this site.
