# tempertemper.net


## Development environment

### Set up

- Clone the remote repo with `git clone git@github.com:tempertemper/www.tempertemper.net.git`
- Ensure you are on the [correct version of node](https://www.tempertemper.net/blog/using-nvm-on-macos)
- Run `npm install` (or `npm i`) in the project root to install the node packages.

### Running
Run `npm start` in the project root to spin up the development environment.

### Updating dependencies
Run `npm update` in the project root to update packages.

### Newsletter signup filtering

Set `NEWSLETTER_BLOCKED_EMAILS` in Netlify's environment variables, available to
Functions in each deploy context that processes newsletter signups. Use exact
email addresses separated by commas, spaces, or newlines. Matching ignores case
and surrounding whitespace; it does not block whole domains.

Matching newsletter signups are ignored before calling Buttondown. They still
appear in Netlify Forms. Unsubscribe requests are still processed for blocked
addresses. An unset or empty variable disables the filter.

Deploy again after changing the variable. Keep the real addresses out of this
public repository; for local development, the variable can go in the ignored
`.env` file.


## Production release

This repository uses [GitHub Flow](https://www.tempertemper.net/blog/simplifying-branching-and-deployment-with-github-flow).

- Update the `.changelog` file with details of what has been added/changed/fixed/removed
- Bump the version number accordingly:
    - For a major: `npm run bump:major`
    - For a minor: `npm run bump:minor`
    - For a patch: `npm run bump:patch`
- Push the changes to the remote
- Raise a PR (Pull Request) on the remote
- Once all tests have passed, merge the PR; this will trigger a deployment to [www.tempertemper.net](https://www.tempertemper.net) and [automatically tag the merge commit with the version number](https://www.tempertemper.net/blog/version-tagging-with-releases-in-github-flow)
- Run `git switch main && git pull -p && git branch -d name-of-branch` locally
