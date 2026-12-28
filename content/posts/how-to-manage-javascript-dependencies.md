---
title: How to manage a website’s JavaScript dependencies
description: How to manage a website’s JavaScript dependencies
date: "2019-10-23T16:58:08.051Z"
tags: [entry, development, javascript, yarn, npm, nodejs, tooling, how-to]
---
Managing a project’s third-party JavaScript dependencies is about as much fun as a poke in the eye. However, even if you’re like me and prefer keeping things lean and as dependency-free as possible, it’s something you’ll likely need to do either in large work projects or as your personal project grows. In this post I tackle it head-on to reduce the problem to some simple concepts and practical techniques.

<!-- excerpt -->

Note: I come from the perspective of someone who works on websites and web apps which use a traditional, server-rendered architecture – think Rails or similar in PHP – or are statically generated, as is my 11ty-powered personal website. I’ve built fully JavaScript-rendered apps before but it’s not really my jam, nor how I recommend building most websites. Also, as the post title suggests, I’m focusing on websites and web apps, rather than dependencies for a distributable npm package. All good? Great – let’s continue.

## Why we install JavaScript package dependencies

We install third-party JavaScript package dependencies for many different reasons. 

Perhaps you want developer tools such as a linter, code formatter or testing library. Or a tool to convert SCSS to CSS, or to minify CSS. 

Perhaps you’ve decided that some JavaScript library is critical to your application – maybe a static site generator like Eleventy which runs at build-time, or a whole client-side JavaScript application framework like React.

Maybe you want a polyfill/ponyfill for an emergent or partially-implemented web standard (such as [template-parts](https://github.com/github/template-parts)) so that you can safely use that feature.

Whatever the reason, the approach of installing and using some third-party tools can aid development by letting you concentrate on your application’s _unique features_ rather than reinventing the wheel for already-solved common tasks.

When building modern applications we can add tried-and-tested open source JavaScript tools, utilities and libraries by installing the relevant [package](https://docs.npmjs.com/about-packages-and-modules) from the [NPM registry](https://www.npmjs.com/). We do this using a _package manager_ such as [npm](https://www.npmjs.com/get-npm) or [yarn](https://yarnpkg.com/).

When you or your collaborators install a package, it manifests itself as a _module_ – a file or directory in the `node_modules` directory. You can then import that module into a server-side JavaScript file to start using it, by using Node.js’s `require` (for older CommonJS modules) or `import` (for newer ES modules).

When our package manager installs a package it logs it in the file `package.json` as a project _dependency_, which is to say that the project depends upon its presence to function properly. It then follows that anyone who wants to run the application should first install its dependencies.

As project owners, you (and your team) are responsible for managing the project’s dependencies over time. This involves:

- updating packages when they release security patches; 
- maintaining compatibility by staying on package upgrade paths; and
- removing installed packages when they are no longer necessary for your project.

While it’s important to keep your dependencies updated, in a recent survey by Sonatype [52% of developers said they find dependency management painful](https://www.sonatype.com/resources/white-paper-state-of-the-software-supply-chain-2019). And I have to agree that it’s not something I generally relish. However, over the years I’ve gotten used to the process and found some things that work for me.

## About package.json

I previously mentioned that when we `npm install [package_name]` it logs that package in `package.json` as a project dependency.  

A `package.json` file is the manifest and configuration file for the Node.js package ecosystem. It was originally designed for distributable JavaScript packages. Its primary job was telling the npm registry how to publish and version a standalone library. 

Later, in the “JS app / SPA” era, it started to be used for configuring a full web application.

Nowadays you’ll routinely find `package.json` files within the full range of modern website and web application codebases. While it is sometimes used as the core blueprint for a full JavaScript application, it is just as commonly used inside non-JavaScript projects – like PHP (Laravel), Ruby on Rails, Python, or static site generators. There, it has a narrower role: to manage dependencies covering frontend build tools, asset compilers, and developer workflows. It acts as a bridge to the Node.js ecosystem which has lots of tools that are perfect for handling those jobs.

### `dependencies` and `devDependencies`

The `package.json` convention for organising your dependencies is to split them between `dependencies` and `devDependencies`. This has caused me some head-scratching in the past, so I’ll offer my thoughts.

npm’s documentation focuses on developing distributable packages – code published for other people to install into their own projects, such as `luxon`. The npm docs talk about people “downloading and using your module”.  In that situation, getting the split right does meaningful work automatically. When someone runs `npm install luxon`, npm installs:
- `luxon` itself;
- everything in luxon’s `dependencies`, because luxon needs those to run; and
- nothing in luxon’s `devDependencies`, such as its test tools, because the person is *using* `luxon` rather than working on it.

So a package author’s grouping of dependencies directly affects every user’s install, and there’s a clear criterion for where they should put a dependency: “does someone using my package need this?”

But a `package.json` in a website codebase is different. Let’s imagine a web app called foo-app. Unlike with `luxon`, nobody runs `npm install foo-app` to “use it in their project”; they either visit the website in their browser, or clone its repo to develop with it. And a developer cloning the repo then running `npm install` (no package name) will automatically get both groups of dependencies. Likewise, a build or CI service will typically run the same command, getting everything too. As one example, Netlify leaves `NODE_ENV` unset by default, and for lack of a more specific value, all dependencies are installed. You could reconfigure that, but the benefit is often negligible, and doing so can introduce unpredictability.

So the criterion “does someone using my package need this?” doesn’t really apply since this isn’t a package that others install. And when all dependencies get installed, the split of `dependencies` and `devDependencies` makes little practical difference and feels kinda academic.

Instead, web app developers come up with their own criteria for where to put dependencies. We might say, for example, that `devDependencies` is for tools needed for development and build, whereas `dependencies` is for code that needs to run in the user’s browser – such as the JS for a web component.

Personally I think it’s somewhat helpful and future-friendly to recognise that we use dependencies for different purposes, and to separate them accordingly. So for a website my approach is:

- Do make use of `dependencies` and `devDependencies` for organising dependencies, but don’t give it too much thought (unless Node.js runs your app in production, or your deployment system skips `devDependencies`).
- Pick a rule for how you’re splitting, then write it down and follow it.

For this website, my rule is:
- `dependencies` is for code that runs in the browser or as part of a Netlify function.
- Everything else goes in `devDependencies`.


## The process

The whole process might go something like this (NB install [yarn](https://yarnpkg.com/) if you haven’t already).

<figure>
  
```bash
# In a new project, start installing and managing 3rd-party packages.
# (only required if your project doesn’t already have a package.json)
yarn init  # or npm init

# Install dependencies (in a project which already has a package.json)
yarn  # or npm i

# Add a 3rd-party library to your project
yarn add package_name   # or npm i package_name

# Add package as a devDependency.
# For tools only required in the local dev environment
# e.g. CLIs, hot reload.
yarn add -D package_name  # or npm i package_name --save-dev 

# Add package but specify a particular version or semver range
# https://devhints.io/semver
# It’s often wise to do this to ensure predictable results.
# caret (^) is useful: allows upgrade to minor but not major versions.
# is >=1.2.3 <2.0.0
yarn add package_name@^1.2.3

# Remove a package
# use this rather than manually deleting from package.json.
# Updates yarn.lock, package.json and removes from node_modules.
yarn remove package_name   # or npm r package_name

# Update one package (optionally to a specific version/range)
yarn upgrade package_name
yarn upgrade package_name@^1.3.2

# Review (in a nice UI) all packages with pending updates, 
# with the option to upgrade whichever you choose
yarn upgrade-interactive

# Upgrade to latest versions rather than
# semver ranges you’ve defined in package.json.
yarn upgrade-interactive -—latest
```

</figure>

## Responding to a security vulnerability in a dependency

If you host your source code on GitHub it’s a great idea to enable [Dependabot](https://github.blog/2020-06-01-keep-all-your-packages-up-to-date-with-dependabot/). Essentially Dependabot has your back with regard to any dependencies that need updated. You set it to send you automated security updates by email so that you know straight away if a vulnerability has been detected in one of your project dependencies and requires action. 

Helpfully, if you have multiple Github repos and more than one of those include the vulnerable package you also get a round-up email with a message something like ‘A new security advisory on lodash affects 8 of your repositories’ with links to the alert for each repo, letting you manage them all at once. Dependabot also works for a variety of languages and techologies—not just JavaScript—so for example in a Rails project it might email you to suggest bumping a package in your `Gemfile`.

### Practical example 

Let’s assume you’ve just recieved a security advisory alert regarding the `minimatch` package.

You can’t see any mention of `minimatch` in your repo’s `package.json` so the next thing to do is run the following:

```bash
npm ls minimatch
```

That’ll provide a friendly, condensed dependency tree view from which you’ll see that in your application, `minimatch` is a _transitive dependency_ (a dependency of a dependency). Specifically, your _direct dependencies_ `11ty` and `eslint` both have a dependency on `minimatch`.

Assuming the fix version of the package is within the semver range you’ve already specified you can easily fix the issue with the following command:

```bash
npm update minimatch
```

[The update command](https://docs.npmjs.com/cli/v8/commands/npm-update) will update each packages listed in your command to its latest version, respecting the semver constraints for your package and its dependencies (if they also require the same package).  

By default `npm update` will not update the semver values of direct dependencies in your project `package.json`. If you want to also update values in `package.json` you can run: `npm update --save`.

### Automated updates

While it’s good to know how to do the above manually, note that for straightforward security fixes [you can have Dependabot speed up and simplify the process for you.](https://docs.github.com/en/github/managing-security-vulnerabilities/configuring-dependabot-security-updates) You can configure Dependabot to automatically open new Pull Requests to address vulnerabilities by updating the relevant dependency. It’ll give the PR a title like:

> Bump `lodash` from `4.17.11` to `4.17.19`

You just need to approve and merge that PR. This is great; it’s really simple and takes care of lots of cases.

Note 1: if you work on a corporate repo that is not set up to ‘automatically open PRs’, often you can still take advantage of Github’s intelligence with just one or two extra manual steps. Just follow the links in your Github security alert email.

Note 2: Dependabot can also be set to do automatic version updates even when your installed version does not have a vulnerability. You can enable this by [adding a `dependabot.yml` to your repo](https://github.blog/2020-06-01-keep-all-your-packages-up-to-date-with-dependabot/#keep-all-your-dependencies-updated). But so far I’ve tended to avoid unpredictability and excess noise by having it manage security updates only.

### Gnarly manual updates

Sometimes Dependabot will alert you to an issue but is unable to fix it for you. Bummer.
 
This might be because the package owner has not yet addressed the security issue. If your need to fix the situtation is not super-urgent, you could raise an issue on the package’s Github repo asking the maintainer (nicely) if they’d be willing to address it… or even submit a PR applying the fix for them. If you don’t have the luxury of time, you’ll want to quickly find another package which can do the same job. An example here might be that you look for a new CSS minifier package because your current one has a longstanding security issue. Having identified a replacement you’d then `remove` package A, `add` package B, then update your code which previously used package A to make it work with package B. Hopefully only minimal changes will be required.

Alternatively the package may have a newer version or versions available but Depandabot can’t suggest a fix because:
1. the closest new version’s version number is beyond the allowed range you specified in `package.json` for the package; or 
2. Dependabot can’t be sure that upgrading wouldn’t break your application.

If the package maintainer has released newer versions then you need to decide which to upgrade to. Your first priority is to address the vulnerability, so often you’ll want to minimise upgrade risk by identifying the closest non-vulnerable version. You might then run `yarn upgrade <package…>@1.3.2`. Note also that you may not need to specify a specific version because your `package.json` might already specify a semver range which includes your target version, and all that’s required is for you to run `yarn upgrade` or `yarn upgrade  <package>` so that the specific ‘locked’ version (as specified in `yarn.lock`) gets updated.

On other occasions you’ll read your security advisory email and the affected package will sound completely unfamiliar… likely because it’s not one you explicitly installed but rather a _sub-dependency_. Y’see, your dependencies have their own `package.json` and dependencies, too. It seems almost unfair to have to worry about these too, however sometimes you do. The vulnerability might even appear several times as a sub-dependency in your lock file’s dependency tree. You need to check that lock file (it contains much more detail than `package.json`), work out which of your top-level dependencies are dependent on the sub-dependency, then go check your options.

Update: use `yarn why sockjs` (replacing `sockjs` as appropriate) to find out why a module you don’t recognise is installed. It’ll let you know what module depends upon it, to help save some time.

When having to work out the required update to address a security vulnerability in a package that is a subdependency, I like to quickly get to a place where the task is framed in plain English, for example:

> To mitigate a vulnerability in `xmlhttprequest-ssl` we need to upgrade `karma` to the closest available version above `4.4.1` where its dependency on `xmlhttprequest-ssl` uses a fixed version i.e. `>=1.6.2` 

#### Case Study 1

I was recently alerted to a ‘high severity’ vulnerability in package `xmlhttprequest-ssl`.

> Dependabot cannot update `xmlhttprequest-ssl` to a non-vulnerable version. The latest possible version that can be installed is `1.5.5` because of the following conflicting dependency: `@11ty/eleventy@0.12.1` requires `xmlhttprequest-ssl@~1.5.4` via a transitive dependency on `engine.io-client@3.5.1`. The earliest fixed version is `1.6.2`.

So, breaking that down:
- `xmlhttprequest-ssl` versions less than `1.6.2` have a security vulnerability;
- that’s a problem because my project currently uses version `1.5.5` (via semver range `~1.5.4`), which I was able to see from checking `package-lock.json`;
- I didn’t explicitly install `xmlhttprequest-ssl`. It’s at the end of a chain of dependencies which began at the `dependencies` of the package `@11ty/eleventy`, which I _did_ explicitly install;
- To fix things I want to be able to install a version of Eleventy which has updated its own dependencies such there’s no longer a subdependency on the vulnerable version of `xmlhttprequest-ssl`; 
- but according to the Dependabot message that’s not possible because even the latest version of Eleventy ([0.12.1](https://github.com/11ty/eleventy/releases/tag/v0.12.1)) is indirectly dependent on a vulnerable version-range of `xmlhttprequest-ssl` (`~1.5.4`);
- based on this knowledge, Dependabot cannot recommend simply upgrading Eleventy as a quick fix.

So I could: 
1. decide it’s safe enough to wait some time for Eleventy to resolve it; or 
2. request Eleventy apply a fix (or submit a PR with the fix myself); or 
3. stop using Eleventy.

#### Case Study 2

A while ago I received the following security notification about a vulnerability affecting a side-project repo.

> dot-prop < 4.2.1 Prototype pollution vulnerability in dot-prop npm package before versions 4.2.1 and 5.1.1 allows an attacker to add arbitrary properties to JavaScript language constructs such as objects.

I wasn’t familar with `dot-prop` but saw that it’s a library that lets you ‘Get, set, or delete a property from a nested object using a dot path’. This is not something I explicitly installed but rather a sub-dependency—a lower-level library that my top-level packages (or their dependencies) use.

Github was telling me that it couldn’t automatically raise a fix PR, so I had to fix it manually. Here’s what I did.

1. looked in `package.json` and found no sign of `dot-prop`;
1. started thinking that it must be a sub-dependency of one or more of the packages I had installed, namely `express`, `hbs`, `request` or `nodemon`;
1. looked in `package-lock.json` and via a <kbd>Cmd-F</kbd> search for `dot-prop` I found that it appeared twice;
1. the first occurrence was as a top-level element of `package-lock.json`s top-level `dependencies` object. This object lists _all_ of the project’s dependencies and sub-dependencies in alphabetical order, providing for each the details of the _specific version_ that is actually installed and ‘locked’; 
1. I noted that the installed version of `dot-prop` was `4.2.0`, which made sense in the context of the Github security message;
1. the other occurrence of `dot-prop` was buried deeper within the dependency tree as a dependency of `configstore`;
1. I was able to work backwards and see that `dot-prop` is required by `configstore` then <kbd>Cmd-F</kbd> search for `configstore` to find that it was required by `update-notifier`, which is turn is required by `nodemon`;
1. I had worked my way up to a top-level dependency `nodemon` (installed version `1.19.2`) and worked out that I would need to update `nodemon` to a version that had resolved the `dot-prop` vulnerability  (if such a version existed); 
1. I then googled ‘nodemon dot-prop’ and found some fairly animated Github issue threads between [Remy](https://twitter.com/remysharp) the maintainer of `nodemon` and some users of the package, culminating in [a fix]((https://github.com/remy/nodemon/issues/1682));
1. I checked [nodemon’s releases](https://github.com/remy/nodemon/releases) and ascertained that my only option if sticking with `nodemon` was to install `v2.0.3`—a new major version. I wouldn’t ideally install a version which might include breaking changes but in this case `nodemon` was just a `devDependency`, not something which should affect other parts of the application, and a developer convenience at that so I went for it safe in the knowledge that I could happily remove this package if necessary;
1. I opened `package.json` and within `devDependencies` manually updated `nodemon` from `^1.19.4` to `^2.0.4`. (If I was in a `yarn` context I’d probably have done this at the command line). I then ran `npm i nodemon` to reinstall the package based on its new version range which would also update the lock file. I was then prompted to run `npm audit fix` which I did, and then I was done;
1. I pushed the change, checked my Github repo’s security section and noted that the alert (and a few others besides) had disappeared. Job’s a goodun!

## Proactively checking for security vulnerabilities

It’s a good idea on any important project to not rely on automated alerts and proactively address vulnerabilities.

Check for vulnerabilities like so:

<figure>

```bash
yarn audit

# for a specific level only
yarn audit --level critical
yarn audit --level high  
```

</figure>

## Files and directories

When managing dependencies, you can expect to see the following files and directories.

- `package.json`
- `yarn.lock`
- `node_modules` (this is the directory into which packages are installed)

### Lock files

As well as `package.json`, you’re likely to also have `yarn.lock` (or `package.lock` or `package-lock.json`) under source control too. As described above, while `package.json` can be less specific about a package’s version and suggest a semver range, the lock file will lock down the specific version to be installed by the package manager when someone runs `yarn` or `npm install`.

You shouldn’t manually change a lock file.

## Upgrading best practices

- Check the package CHANGELOG or releases on Github to see what has changed between versions and if there have been any breaking changes (especially when upgrading to the latest version).
- Use a dedicated Pull Request (PR) for upgrading packages. Keep the tasks separate from new features and bug fixes.
- Upgrade to the latest minor version (using `yarn upgrade-interactive`) and merge that before upgrading to major versions (using `yarn upgrade-interactive -—latest`).
- Test your work on a staging server (or Netlify preview build) before deploying to production.

## References
- [NPM vs Yarn cheatsheet](https://shift.infinite.red/npm-vs-yarn-cheat-sheet-8755b092e5cc)
- [Yarn workflow](https://classic.yarnpkg.com/en/docs/yarn-workflow/)
- [Semver cheatsheet](https://devhints.io/semver)
- [Good explanation of the purpose of a lock file](https://www.robertcooper.me/how-yarn-lock-files-work-and-upgrading-dependencies)
