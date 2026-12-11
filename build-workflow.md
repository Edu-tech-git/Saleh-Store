# build-workflow.yml.txt

الملف اللي جنبه هو نفسه اللي لازم يتحط في الريبو في المسار `.github/workflows/build.yml`. بعد كده الموقع بيتبني ويتنشر من جيت هاب نفسه بعد أي تعديل، ومسار النشر في Settings → Pages بيتحول لـ GitHub Actions.

The file `build-workflow.yml.txt` next to this note is exactly what goes into the repository at `.github/workflows/build.yml`. It builds the site and publishes it through GitHub's Pages deployment (not a branch), so any change made from the dashboard goes live on its own. Nothing is committed back into `docs/`.
