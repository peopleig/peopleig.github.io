# Portfolio-V2
Because the first one was kinda shit.  

### Setup
Follow the below instructions
``` bash
npm install
npm run dev # To open the local preview
npm run build # Produces static site in dist/
npm run preview # Serves the built site over HTTP
```

### Details

The intro and homepage layout are in `src/pages/index.astro`.  
Projects and the reading list are in `src/content/portfolio.ts`. Photo metadata is in `src/content/photography.ts`.  
Add or edit the Markdown files in `src/pages/writing/` to update the writing section.  

The default build uses `/` as its base path for [peopleig.github.io](https://peopleig.github.io/). The [Pages workflow](.github/workflows/deploy.yml) builds and publishes the site when changes reach `main`.

### GitHub language stats

The Projects chart combines GitHub's language-byte totals across repositories owned by `peopleig` and `tokio-drift`. The [refresh workflow](.github/workflows/language-stats.yml) checks daily and updates the chart on alternate UTC days without rebuilding the site. It publishes the top six language shares and an Other group as a JSON file on the `language-stats` branch.

1. [Create two fine-grained tokens](https://github.com/settings/personal-access-tokens/new). Set the resource owner to `peopleig` for one and `tokio-drift` for the other. Choose **All repositories** for each owner and keep repository permissions at **Metadata: Read-only**. If the organization requires approval, approve the `tokio-drift` token before running the sync.
2. Add them as Actions repository secrets named `PEOPLEIG_LANGUAGE_TOKEN` and `TOKIO_DRIFT_LANGUAGE_TOKEN` in the portfolio repo.
3. Once the workflow is on the default branch, run **Refresh language stats** from the Actions tab to populate the chart immediately.

The chart uses its public-repository snapshot until the combined data is available. Refresh the public snapshot locally with `node scripts/sync-language-stats.mjs src/content/public-language-stats.json --public`.
