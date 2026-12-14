# Adding interactive build examples

1. Add a `.glb` model file to the repository, for example `models/grip-machine.glb`. Keep individual models reasonably small so the page loads quickly.
2. Add an entry to `builds-data.js`:

   ```js
   {
       title: "Grip machine",
       description: "Short build description.",
       model: "models/grip-machine.glb",
       alt: "Three-dimensional view of the grip machine",
       requestType: "Strongman",
       requestItem: "Grip machine"
   }
   ```

3. Optionally add a `poster` image path to show before the model loads. The viewer supports dragging to rotate and standard scroll/pinch zoom controls.

The page loads Google's `<model-viewer>` module only when at least one model is listed. Model files must be owned or licensed for use on this site.

If a model's up-axis differs from the viewer's expected orientation, add an `orientation` value in degrees, such as `orientation: "-90deg 0deg 0deg"` for a model whose vertical axis is Z.
