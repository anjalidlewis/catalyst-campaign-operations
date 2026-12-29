const Live = (() => {
    const config = /*CONFIG*/null;
    let auth, api, fs, store, stop, epoch = 0, phase = 'idle', message = '', busy = false;
    const cards = new Map(), tracking = new Set(), problems = new Map();
    const enabled = () => mode === 'cloud' && hosted && config && location.hostname === config.host;
    function summary(c, revision) {
        if (!c || c.demo || c.archived || !Number.isSafeInteger(revision) || revision <= 0)
            throw Error('Not an active saved campaign');
        const { ready, held, suppressed } = rollup(c);
        return { name: c.name, due: c.due, ready, held, suppressed, revision };
    }
    function draw() {
        if ($('liveStrip'))
            $('liveStrip').innerHTML = strip();
        if ($('livePanel'))
            $('livePanel').innerHTML = panel();
    }
    function change(p, m = '') { phase = p; message = m; draw(); }
    function strip() {
        if (!enabled())
            return '';
        const real = data.filter(c => !c.archived && !c.demo), on = phase === 'live';
        return `<div class="liveStrip"><div><b>${icon('cloud', 18)} ${on ? 'Firebase connected' : 'Launch board'}</b><small>${on ? cards.size + ' summaries · ' + tracking.size + ' syncing in this tab' : phase === 'idle' ? 'Track readiness across devices with Google sign-in.' : esc(message)}</small></div>
  <button class="sm" onclick="Live.open()">${on ? 'Open board' : phase === 'idle' ? 'Connect Firebase' : 'Connection settings'}</button></div>`;
    }
    function panel() {
        const signout = auth?.currentUser ? '<button onclick="Live.disconnect()">Disconnect</button>' : '';
        const msg = `<p role="status">${esc(message)}</p>`;
        if (phase !== 'live')
            return `<div class="stack">${msg}${phase === 'ready' ? '<button class="primary" onclick="Live.login()">Continue with Google</button>' : phase === 'error' ? '<button onclick="Live.load()">Try again</button>' : ''}${signout}
  <p class="small">Use your project owner account. Sign-in lasts for this tab session. Connecting reads the private board. Choose which campaigns to sync next.</p></div>`;
        let rows = '';
        for (const id of new Set([...data.filter(c => !c.demo && !c.archived).map(c => c.id), ...cards.keys()])) {
            if (!/^a[0-9a-f]{20}$/.test(id))
                continue;
            const c = data.find(x => x.id === id && !x.demo && !x.archived), r = cards.get(id), on = tracking.has(id);
            rows += `<article class="inset stack"><h3>${esc(c?.name || r?.name)}</h3>
   ${r ? `<div><b>${num(r.ready)} ready · ${num(r.held)} held · ${num(r.suppressed)} suppressed</b><p class="small">Due ${when(r.due)} · Revision ${num(r.revision)} · Synced ${when(r.synced?.toDate?.())}</p></div>` : '<p>No summary in Firebase.</p>'}
   ${problems.has(id) ? `<p class="badtxt" role="alert">${esc(problems.get(id))}</p>` : ''}
   ${c && r && revisions.get(id) < r.revision ? '<p>Another device saved a newer revision. Reload before editing.</p>' : ''}
   <div class="row">${c ? `<button class="sm ${on ? '' : 'primary'}" onclick="Live.toggle('${id}')">${on ? 'Stop syncing' : 'Sync this campaign'}</button><button class="sm" onclick="openCampaign('${id}')">Open</button>` : ''}
   ${r && !on ? `<button class="sm" onclick="Live.remove('${id}')">Remove summary</button>` : ''}</div></article>`;
        }
        return `<div class="stack">${msg}<p class="small">Sync sends the campaign name, local deadline, counts, revision and timestamp after each private save in this tab. Contact lists, notes and creative stay here. Synced summaries remain until removed.</p>${rows || '<div class="inset">Create a campaign to start your board. Examples stay separate.</div>'}<div class="row">${signout}<button onclick="editor()">New campaign</button></div></div>`;
    }
    function open() {
        if (!enabled())
            return toast('Open the signed-in Catalyst site to connect Firebase.');
        modal('Firebase launch board', '<div id="livePanel"></div>');
        draw();
        if (phase === 'idle')
            load();
    }
    async function load() {
        if (!enabled() || busy)
            return;
        busy = true;
        change('loading', 'Connecting to the Firebase web app…');
        try {
            const base = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
            const [core, a, f] = await Promise.all(['app', 'auth', 'firestore'].map(x => import(base + x + '.js')));
            const app = core.getApps().length ? core.getApp() : core.initializeApp(config);
            api = a;
            fs = f;
            auth = a.getAuth(app);
            store = f.getFirestore(app);
            await a.setPersistence(auth, a.browserSessionPersistence);
            await auth.authStateReady();
            if (auth.currentUser)
                watch();
            else
                change('ready', 'Firebase is ready for Google sign-in.');
        }
        catch (e) {
            change('error', 'Firebase could not load. Check your connection and browser permissions. Private saves still work.');
        }
        finally {
            busy = false;
        }
    }
    async function login() {
        if (busy || phase !== 'ready')
            return;
        busy = true;
        try {
            const provider = new api.GoogleAuthProvider();
            provider.setCustomParameters({ prompt: 'select_account' });
            const request = api.signInWithPopup(auth, provider);
            change('loading', 'Finish sign-in in the Google window.');
            await request;
            watch();
        }
        catch (e) {
            change('ready', e.code === 'auth/popup-blocked' ? 'Allow pop-ups for Catalyst and try again.' : e.code === 'auth/unauthorized-domain' ? 'Open the authorized private Catalyst domain.' : 'Sign-in did not finish. Try again with your owner account.');
        }
        finally {
            busy = false;
        }
    }
    function watch() {
        stop?.();
        const session = ++epoch;
        change('checking', 'Verifying access to the private launch board…');
        stop = fs.onSnapshot(fs.collection(store, 'launches'), { includeMetadataChanges: true }, snapshot => {
            if (session !== epoch || snapshot.metadata.hasPendingWrites)
                return;
            if (snapshot.metadata.fromCache) {
                change('checking', 'Waiting for Firestore. Local changes will need a new sync.');
                tracking.clear();
                return;
            }
            cards.clear();
            for (const d of snapshot.docs)
                cards.set(d.id, d.data());
            change('live', 'Connected · Updated ' + new Date().toLocaleTimeString());
        }, async (err) => {
            if (session !== epoch)
                return;
            tracking.clear();
            cards.clear();
            problems.clear();
            await api.signOut(auth).catch(() => { });
            change('error', err.code === 'permission-denied' ? 'Access denied. Use the verified Google account that owns this project.' : 'Firestore could not confirm access. Reconnect to try again.');
        });
    }
    async function disconnect() {
        ++epoch;
        stop?.();
        stop = null;
        cards.clear();
        tracking.clear();
        problems.clear();
        change('loading', 'Disconnecting…');
        try {
            await api.signOut(auth);
            change('ready', 'Disconnected. Saved summaries remain in Firestore.');
        }
        catch {
            change('error', 'Sign-out failed. Close this tab to end the session.');
        }
    }
    async function publish(c, rev) {
        if (!tracking.has(c.id) || phase !== 'live')
            return;
        if (c.archived || c.demo) {
            tracking.delete(c.id);
            draw();
            return;
        }
        const n = epoch;
        try {
            const doc = fs.doc(store, 'launches', c.id), payload = summary(c, rev);
            await fs.runTransaction(store, async (tx) => {
                const remote = await tx.get(doc);
                if (epoch !== n || !tracking.has(c.id) || phase !== 'live')
                    throw Error();
                if (remote.exists() && remote.data().revision > rev)
                    throw Error();
                tx.set(doc, { ...payload, synced: fs.serverTimestamp() });
            });
            if (n === epoch)
                problems.delete(c.id);
        }
        catch {
            if (n !== epoch || !tracking.has(c.id))
                return;
            tracking.delete(c.id);
            problems.set(c.id, 'Sync stopped. Check the connection and reload if another device saved a newer revision.');
            toast('Firebase sync paused. Check the launch board.');
        }
        finally {
            draw();
        }
    }
    function toggle(id) {
        if (tracking.delete(id)) {
            draw();
            return;
        }
        const c = data.find(x => x.id === id);
        if (!c || c.demo || c.archived || phase !== 'live' || !revisions.has(id) || working || failures.has(id))
            return toast('Finish saving this campaign before syncing.');
        tracking.add(id);
        problems.delete(id);
        draw();
        publish(c, revisions.get(id));
    }
    async function remove(id, ok = false) {
        if (!cards.has(id) || tracking.has(id) || phase !== 'live')
            return;
        if (!ok)
            return modal('Remove summary?', `<div class="stack"><p>Remove ${esc(cards.get(id).name)} from Firebase? Your original campaign stays in Catalyst. Other connected tabs can sync it again.</p><button onclick="Live.remove('${id}',true)">Remove from Firebase</button><button onclick="Live.open()">Cancel</button></div>`);
        try {
            await fs.deleteDoc(fs.doc(store, 'launches', id));
            problems.delete(id);
            open();
        }
        catch {
            toast('Could not remove this summary. Check your connection.');
        }
    }
    return { open, strip, load, login, disconnect, toggle, remove, publish, summary, enabled };
})();
