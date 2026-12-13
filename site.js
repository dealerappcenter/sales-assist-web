const menu = document.querySelector('#menu');
const nav = document.querySelector('#links');

function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
}

menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
        toggleMenu(false);
        menu.focus();
    }
});

const preview = document.querySelector('.preview');
if (preview) {
    const choices = document.querySelectorAll('.choices button');
    const replay = preview.querySelector('.replay');
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');

    const examples = {
        lead: {
            completed: new Set(['interest']),
            buyer: 'Alex', coBuyer: 'Jamie',
            vehicle: 'Silver SUV · Active lead',
            note: 'Alex asked about the silver SUV and is free tomorrow afternoon. A time for the test drive is still open.',
            assist: 'Offer Alex two test drive times tomorrow afternoon and ask which one works best.',
            tools: 'Vehicle availability checked. The next step is to schedule Alex’s test drive.'
        },
        visit: {
            completed: new Set(['interest', 'appointment']),
            buyer: 'Jordan', coBuyer: 'Riley',
            vehicle: 'Blue sedan · Appointment set',
            note: 'Jordan confirmed a test drive for tomorrow at 3 PM. A reminder is scheduled.',
            assist: 'Have the blue sedan ready before 3 PM. Include the showroom entrance and parking directions in the reminder.',
            tools: 'Appointment confirmed for tomorrow at 3 PM. The calendar and reminder are up to date.'
        },
        docs: {
            completed: new Set(['interest', 'appointment', 'trade', 'credit']),
            buyer: 'Casey', coBuyer: 'Taylor',
            vehicle: 'White crossover · Documents',
            note: 'Casey is ready to scan a driver’s license. Taylor is the co-buyer.',
            assist: 'Send Casey a license verification link and Taylor a separate credit application.',
            tools: 'Use the checklist to manage both requests. Each person gets a private link.'
        }
    };
    const search = document.querySelector('.buyers input');
    const views = preview.querySelectorAll('.channels button, .tools');
    const info = preview.querySelector('#sample-info');
    const messages = preview.querySelector('#messages');
    let example = examples.lead;

    const checklist = document.querySelector('#dealer-checklist');
    const steps = [...checklist.querySelectorAll('input, .request')];
    const progress = checklist.querySelector('progress');
    const thread = preview.querySelector('#request-thread');
    const exchange = thread.querySelector('.exchange');
    const actions = thread.querySelector('.request-actions');
    const shortcut = preview.querySelector('.chat-request');
    const sms = preview.querySelector('[aria-controls="messages"]');
    const requests = {
        id: {
            person: 'buyer',
            title: 'License verification',
            ask: 'please use this secure link to scan your driver’s license.',
            reminder: 'we still need your license scan. Can you upload it now using your secure link?',
            file: 'Driver’s license · Front and back',
            reply: 'I’ve uploaded both sides of my license.',
            receipt: 'Your license is verified. You’re all set for this step.',
            result: 'ID verified and saved to the deal jacket'
        },
        joint: {
            person: 'coBuyer',
            title: 'Co-buyer credit application',
            ask: 'as the co-buyer, please complete your own credit application using this private link.',
            reminder: 'we still need your co-buyer application. Please finish it using your private link.',
            file: 'Credit application · Ready for review',
            reply: 'I’ve submitted my application.',
            receipt: 'We received your application. Our finance team will review it and follow up.',
            result: 'Co-buyer application received for review'
        }
    };
    progress.max = steps.length;

    function resetDeal(deal) {
        deal.initial ??= new Set(deal.completed);
        deal.completed = new Set(deal.initial);
        deal.requests = {};
        deal.reminded = new Set();
    }
    Object.values(examples).forEach(resetDeal);

    function nextStep() {
        const next = steps.find(step => !example.completed.has(step.dataset.task || step.value));
        if (!next) return 'All steps complete';
        if (!next.dataset.task) return 'Up next · ' + next.labels[0].textContent;
        const key = next.dataset.task;
        const person = example[requests[key].person];
        return (example.requests[key] ? 'Waiting for ' : 'Request from ') + person + ' · ' + requests[key].title;
    }

    function updateChecklist() {
        steps.forEach(step => {
            const key = step.dataset.task;
            if (!key) {
                step.checked = example.completed.has(step.value);
                return;
            }
            const state = example.requests[key];
            const person = example[requests[key].person];
            const status = { sent: 'Waiting', reminded: 'Reminded', done: key === 'id' ? 'Verified' : 'Received' };
            step.dataset.state = state || 'ready';
            step.querySelector('small').textContent = state ? status[state] + ' · ' + person : 'Send request to ' + person + ' →';
        });
        const pending = Object.keys(requests).find(key => !example.completed.has(key));
        const target = pending || 'id';
        shortcut.dataset.task = target;
        shortcut.textContent = pending
            ? (example.requests[target] ? 'View pending request · ' : 'Send request · ') + requests[target].title + ' →'
            : 'View verified license exchange →';
        const docs = examples.docs;
        preview.querySelector('#docs strong').textContent = docs.completed.has('id')
            ? 'ID verified · Added to deal jacket'
            : docs.requests.id ? 'Waiting for Casey’s license scan' : 'Buyer ready for license verification';
        progress.value = example.completed.size;
        checklist.querySelector('#completed').textContent = progress.value + ' / ' + steps.length;
        checklist.querySelector('.dealer-next').textContent = nextStep();
    }

    function addLine(style, sender, text) {
        const line = document.createElement('div');
        line.className = style;
        const label = document.createElement('b');
        label.textContent = sender;
        line.append(label, text);
        exchange.append(line);
    }

    function action(label, handler) {
        const button = document.createElement('button');
        button.textContent = label;
        button.addEventListener('click', handler);
        actions.append(button);
    }

    // Only local demo state changes. Each recipient has a separate conversation.
    function openRequest(key, state = example.requests[key] || 'sent', automatic = false) {
        if (state === 'reminded') example.reminded.add(key);
        thread.classList.toggle('compact', automatic);
        example.requests[key] = state;
        const task = requests[key];
        const name = example[task.person];
        const role = key === 'id' ? 'Buyer' : 'Co-buyer';
        if (state === 'done') example.completed.add(key);
        updateChecklist();
        preview.classList.remove('playing');
        messages.hidden = info.hidden = true;
        thread.hidden = false;
        views.forEach(view => view.setAttribute('aria-pressed', 'false'));
        preview.querySelector('#buyer').textContent = name + ' · ' + role;
        preview.querySelector('#vehicle').textContent = task.title;
        exchange.replaceChildren();
        actions.replaceChildren();
        addLine('outgoing', 'Sally → ' + name, 'Hi ' + name + ', ' + task.ask);
        if (example.reminded.has(key)) {
            addLine('outgoing', 'Sally · Reminder', name + ', ' + task.reminder);
        }
        if (state === 'done') {
            addLine('incoming', name, task.reply);
            let receipt = 'Thanks, ' + name + '! ' + task.receipt;
            if (key === 'id' && !example.completed.has('insurance')) {
                receipt += ' Please have your proof of insurance ready for the dealership.';
            }
            addLine('outgoing', 'Sally', receipt);
            addLine('notice', 'Dealer notified · ' + example.buyer + '’s deal', task.result + '. ' + nextStep());
            const other = key === 'id' ? 'joint' : 'id';
            if (!example.completed.has(other)) {
                action((example.requests[other] ? 'View ' : 'Send ') + requests[other].title.toLowerCase(), () => openRequest(other));
            }
            action('View conversation', () => showView(sms));
        } else {
            addLine('sample-form', name + '’s secure link · Simulation', task.file);
            action('Submit as ' + name, () => openRequest(key, 'done'));
            if (state === 'sent') {
                action('Remind ' + name, () => openRequest(key, 'reminded'));
            }
        }
        if (automatic) return;
        actions.firstElementChild.focus({ preventScroll: true });
        if (thread.getBoundingClientRect().top < 90 || actions.getBoundingClientRect().bottom > innerHeight) {
            preview.scrollIntoView({ block: 'start' });
        }
    }

    shortcut.addEventListener('click', () => openRequest(shortcut.dataset.task));
    steps.forEach(step => {
        if (step.dataset.task) {
            step.addEventListener('click', () => openRequest(step.dataset.task));
        } else {
            step.addEventListener('change', () => {
                if (step.checked) example.completed.add(step.value);
                else example.completed.delete(step.value);
                updateChecklist();
            });
        }
    });
    checklist.querySelector('.reset-deal').addEventListener('click', () => {
        resetDeal(example);
        updateChecklist();
        showView(sms);
    });
    thread.querySelector('.back-chat').addEventListener('click', () => {
        showView(sms);
        sms.focus();
    });
    updateChecklist();

    search.addEventListener('input', () => {
        const query = search.value.trim().toLowerCase();
        choices.forEach(button => {
            button.hidden = !button.textContent.toLowerCase().includes(query);
        });
        document.querySelector('.buyers [role="status"]').hidden = [...choices].some(button => !button.hidden);
    });

    // Keep the first message intact for screen readers while animating its visual copy.
    preview.querySelectorAll('.conversation p:first-child').forEach(message => {
        const original = document.createElement('span');
        original.className = 'sr-only';
        original.textContent = message.textContent;
        const typed = document.createElement('span');
        typed.setAttribute('aria-hidden', 'true');
        Array.from(original.textContent).forEach((letter, index) => {
            const span = document.createElement('span');
            span.textContent = letter;
            span.style.animationDelay = index * 26 + 'ms';
            typed.append(span);
        });
        message.replaceChildren(original, typed);
    });

    function play() {
        if (!motion.matches || messages.hidden) return;
        preview.classList.remove('playing');
        // Flush the previous animation so replay also works mid-conversation.
        void preview.offsetWidth;
        preview.classList.add('playing');
        replay.hidden = false;
    }

    function showView(view) {
        thread.hidden = true;
        preview.querySelector('#buyer').textContent = document.querySelector('.choices [aria-pressed=true] b').textContent;
        preview.querySelector('#vehicle').textContent = example.vehicle;
        views.forEach(button => button.setAttribute('aria-pressed', String(button === view)));
        messages.hidden = view.getAttribute('aria-controls') !== 'messages';
        info.hidden = !messages.hidden;
        if (messages.hidden) {
            info.querySelector('h3').textContent = view.textContent;
            const updates = Object.entries(example.requests).map(([key, state]) => {
                const task = requests[key];
                const person = example[task.person];
                if (state === 'done') return person + ' · ' + task.result + '.';
                return task.title + ' · ' + (state === 'sent' ? 'Sent to ' : 'Reminder sent to ') + person + '.';
            });
            let detail = example[view.dataset.field];
            if (updates.length) {
                const waiting = Object.keys(example.requests).filter(key => !example.completed.has(key));
                const reminders = waiting.map(key => 'Remind ' + example[requests[key].person]
                    + ' about the ' + requests[key].title.toLowerCase() + '.');
                const content = {
                    note: updates.join(' '),
                    assist: [...reminders, nextStep()].join(' '),
                    tools: 'Open a checklist request to review its messages and submission status. ' + nextStep()
                };
                detail = content[view.dataset.field];
            }
            info.querySelector('p').textContent = detail;
        } else {
            play();
        }
    }

    views.forEach(view => view.addEventListener('click', () => showView(view)));

    function selectBuyer(id) {
        choices.forEach(button => {
            const selected = id === button.getAttribute('aria-controls');
            button.setAttribute('aria-pressed', String(selected));
            document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
        });
        example = examples[id];
        updateChecklist();
        showView(sms);
    }

    choices.forEach(choice => {
        choice.addEventListener('click', () => selectBuyer(choice.getAttribute('aria-controls')));
    });
    replay.addEventListener('click', play);

    // Use the same demo actions as manual play, without moving focus or scrolling.
    const demo = document.querySelector('#crm');
    const control = document.querySelector('#tour-control');
    const stage = document.querySelector('#tour-stage');
    const scenes = [
        ['Lead follow-up', 5800, () => selectBuyer('lead')],
        ['Test drive', 5800, () => selectBuyer('visit')],
        ['Document collection', 5800, () => selectBuyer('docs')],
        ['License request', 3400, () => openRequest('id', 'sent', true)],
        ['Buyer reminder', 3200, () => openRequest('id', 'reminded', true)],
        ['License verified', 6000, () => openRequest('id', 'done', true)],
        ['Credit application', 3600, () => openRequest('joint', 'sent', true)],
        ['Co-buyer reminder', 3400, () => openRequest('joint', 'reminded', true)],
        ['Application received', 6000, () => openRequest('joint', 'done', true)]
    ];
    let touring = motion.matches;
    let visible = false;
    let paused = false;
    let scene = -1;
    let timer;
    let deadline;
    let remaining = 0;

    function stopTour(finished = false) {
        clearTimeout(timer);
        timer = undefined;
        touring = false;
        preview.classList.remove('touring', 'tour-paused');
        control.textContent = finished ? 'Replay demo' : 'Play demo';
        stage.textContent = finished ? 'Demo complete' : 'Explore the inbox';
    }

    function advance() {
        timer = undefined;
        scene++;
        if (scene === scenes.length) {
            stopTour(true);
            return;
        }
        const [title, duration, render] = scenes[scene];
        stage.textContent = (scene + 1) + ' / ' + scenes.length + ' · ' + title;
        render();
        remaining = duration;
        syncTour();
    }

    // Preserve the time left in the current scene when paused or out of view.
    function syncTour() {
        if (!touring) return;
        const running = visible && !document.hidden && !paused;
        control.textContent = paused ? 'Resume demo' : 'Pause demo';
        preview.classList.toggle('tour-paused', !running);
        if (!running && timer !== undefined) {
            clearTimeout(timer);
            timer = undefined;
            remaining = Math.max(0, deadline - performance.now());
        } else if (running && timer === undefined) {
            preview.classList.add('touring');
            deadline = performance.now() + remaining;
            timer = setTimeout(advance, remaining);
        }
    }

    control.addEventListener('click', () => {
        if (touring) {
            paused = !paused;
        } else {
            search.value = '';
            choices.forEach(button => button.hidden = false);
            document.querySelector('.buyers [role="status"]').hidden = true;
            Object.values(examples).forEach(resetDeal);
            scene = -1;
            remaining = 0;
            touring = true;
            paused = false;
        }
        syncTour();
    });

    function takeOver(event) {
        if (touring && !control.contains(event.target) && event.target.closest('button, input, label')) {
            stopTour();
        }
    }
    for (const event of ['pointerdown', 'focusin', 'click', 'input']) {
        demo.addEventListener(event, takeOver, true);
    }
    const observer = new IntersectionObserver(entries => {
        const entry = entries[entries.length - 1];
        visible = entry.intersectionRatio >= 0.3;
        syncTour();
    }, { threshold: 0.3 });
    observer.observe(preview);
    document.addEventListener('visibilitychange', syncTour);
    motion.addEventListener('change', () => {
        if (!motion.matches) stopTour();
    });
    syncTour();

}

function showPlatform() {
    if (location.hash === '#platform') document.querySelector('#platform').open = true;
}
window.addEventListener('hashchange', showPlatform);
showPlatform();
