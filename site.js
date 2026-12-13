const menu = document.querySelector('#menu');
const nav = document.querySelector('#links');

function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
}

menu.addEventListener('click', () => {
    const opening = !nav.classList.contains('open');
    toggleMenu(opening);
    if (opening) nav.querySelector('a').focus({ preventScroll: true });
});
document.addEventListener('focusin', event => {
    if (nav.classList.contains('open') && !nav.contains(event.target) && event.target !== menu) {
        toggleMenu(false);
    }
});
window.matchMedia('(max-width: 1000px)').addEventListener('change', () => toggleMenu(false));
document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
        toggleMenu(false);
        menu.focus();
    }
});

const language = document.querySelector('.language');
if (language) {
    const destination = language.getAttribute('href');
    function syncLanguageLink() {
        language.href = destination + location.hash;
    }
    window.addEventListener('hashchange', syncLanguageLink);
    syncLanguageLink();
}

const preview = document.querySelector('.preview');
if (preview) {
    const spanish = document.documentElement.lang === 'es';
    const t = (en, es) => spanish ? es : en;
    const choices = document.querySelectorAll('.choices button');
    const replay = preview.querySelector('.replay');
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');

    const examples = {
        lead: {
            completed: new Set(['interest']),
            buyer: 'Alex', coBuyer: 'Jamie',
            vehicle: t('Silver SUV · Active lead', 'SUV plateada · Cliente potencial'),
            note: t('Alex asked about the silver SUV and is free tomorrow afternoon. A time for the test drive is still open.', 'Alex preguntó por la SUV plateada y tiene tiempo mañana por la tarde. Falta acordar la hora de la prueba.'),
            assist: t('Offer Alex two test drive times tomorrow afternoon and ask which one works best.', 'Ofrécele a Alex dos horarios para mañana por la tarde y pregúntale cuál prefiere.'),
            tools: t('Vehicle availability checked. The next step is to schedule Alex’s test drive.', 'Disponibilidad confirmada. El siguiente paso es agendar la prueba de manejo de Alex.')
        },
        visit: {
            completed: new Set(['interest', 'appointment']),
            buyer: 'Jordan', coBuyer: 'Riley',
            vehicle: t('Blue sedan · Appointment set', 'Sedán azul · Cita confirmada'),
            note: t('Jordan confirmed a test drive for tomorrow at 3 PM. A reminder is scheduled.', 'Jordan confirmó la prueba para mañana a las 3 de la tarde. Ya se programó un recordatorio.'),
            assist: t('Have the blue sedan ready before 3 PM. Include the showroom entrance and parking directions in the reminder.', 'Prepara el sedán azul antes de las 3. En el recordatorio, indica cómo llegar a la entrada y dónde estacionar.'),
            tools: t('Appointment confirmed for tomorrow at 3 PM. The calendar and reminder are up to date.', 'Cita confirmada para mañana a las 3 de la tarde. El calendario y el recordatorio están al día.')
        },
        docs: {
            completed: new Set(['interest', 'appointment', 'trade', 'credit']),
            buyer: 'Casey', coBuyer: 'Taylor',
            vehicle: t('White crossover · Documents', 'Crossover blanco · Documentos'),
            note: t('Casey is ready to scan a driver’s license. Taylor is the co-buyer.', 'Casey ya puede escanear su licencia. Taylor es el cocomprador.'),
            assist: t('Send Casey a license verification link and Taylor a separate credit application.', 'Envía a Casey el enlace para verificar la licencia y a Taylor su propia solicitud de crédito.'),
            tools: t('Use the checklist to manage both requests. Each person gets a private link.', 'Gestiona ambas solicitudes desde la lista de tareas. Cada persona recibe un enlace privado.')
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
            title: t('License verification', 'Verificación de licencia'),
            ask: t('please use this secure link to scan your driver’s license.', 'usa este enlace seguro para escanear tu licencia de conducir.'),
            reminder: t('we still need your license scan. Can you upload it now using your secure link?', 'todavía necesitamos una copia de tu licencia. ¿Puedes subirla ahora con tu enlace seguro?'),
            file: t('Driver’s license · Front and back', 'Licencia de conducir · Ambos lados'),
            reply: t('I’ve uploaded both sides of my license.', 'Ya subí los dos lados de mi licencia.'),
            receipt: t('Your license is verified. You’re all set for this step.', 'Verificamos tu licencia. Ya completaste este paso.'),
            result: t('ID verified and saved to the deal jacket', 'Identificación verificada y guardada en el expediente')
        },
        joint: {
            person: 'coBuyer',
            title: t('Co-buyer credit application', 'Solicitud de crédito del cocomprador'),
            ask: t('as the co-buyer, please complete your own credit application using this private link.', 'como cocomprador, completa tu propia solicitud de crédito con este enlace privado.'),
            reminder: t('we still need your co-buyer application. Please finish it using your private link.', 'aún falta tu solicitud de crédito como cocomprador. Por favor, complétala con tu enlace privado.'),
            file: t('Credit application · Ready for review', 'Solicitud de crédito · Lista para revisión'),
            reply: t('I’ve submitted my application.', 'Ya envié mi solicitud.'),
            receipt: t('We received your application. Our finance team will review it and follow up.', 'Recibimos tu solicitud. El equipo de finanzas la revisará y se pondrá en contacto contigo.'),
            result: t('Co-buyer application received for review', 'Solicitud del cocomprador recibida para revisión')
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
        if (!next) return t('All steps complete', 'Todas las tareas completadas');
        if (!next.dataset.task) return t('Up next · ', 'Siguiente paso · ') + next.labels[0].textContent;
        const key = next.dataset.task;
        const person = example[requests[key].person];
        return (example.requests[key] ? t('Waiting for ', 'En espera de ') : t('Request from ', 'Pedir a ')) + person + ' · ' + requests[key].title;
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
            const status = { sent: t('Waiting', 'Pendiente'), reminded: t('Reminded', 'Recordatorio enviado'), done: key === 'id' ? t('Verified', 'Verificada') : t('Received', 'Recibida') };
            step.dataset.state = state || 'ready';
            step.querySelector('small').textContent = state ? status[state] + ' · ' + person : t('Send request to ', 'Enviar solicitud a ') + person + ' →';
        });
        const pending = Object.keys(requests).find(key => !example.completed.has(key));
        const target = pending || 'id';
        shortcut.dataset.task = target;
        shortcut.textContent = pending
            ? (example.requests[target] ? t('View pending request · ', 'Ver solicitud pendiente · ') : t('Send request · ', 'Enviar solicitud · ')) + requests[target].title + ' →'
            : t('View verified license exchange →', 'Ver conversación sobre la licencia →');
        const docs = examples.docs;
        preview.querySelector('#docs strong').textContent = docs.completed.has('id')
            ? t('ID verified · Added to deal jacket', 'Identificación verificada y archivada')
            : docs.requests.id ? t('Waiting for Casey’s license scan', 'En espera de la licencia de Casey') : t('Buyer ready for license verification', 'Todo listo para verificar la licencia');
        progress.value = example.completed.size;
        checklist.querySelector('#completed').textContent = progress.value + ' / ' + steps.length;
        checklist.querySelector('.dealer-next').textContent = nextStep();
        preview.querySelector('.task-count').textContent = progress.value + '/' + steps.length;
        preview.querySelector('.task-target').textContent = example.buyer + ' · ' + nextStep();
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
        const role = key === 'id' ? t('Buyer', 'Comprador') : t('Co-buyer', 'Cocomprador');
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
        addLine('outgoing', 'Sally → ' + name, t('Hi ', 'Hola, ') + name + ', ' + task.ask);
        if (example.reminded.has(key)) {
            addLine('outgoing', t('Sally · Reminder', 'Sally · Recordatorio'), name + ', ' + task.reminder);
        }
        if (state === 'done') {
            addLine('incoming', name, task.reply);
            let receipt = t('Thanks, ', '¡Gracias, ') + name + '! ' + task.receipt;
            if (key === 'id' && !example.completed.has('insurance')) {
                receipt += t(' Please have your proof of insurance ready for the dealership.', ' Ten a mano tu comprobante de seguro para el concesionario.');
            }
            addLine('outgoing', 'Sally', receipt);
            addLine('notice', t(`Dealer notified · ${example.buyer}’s deal`, `Aviso al concesionario · Venta de ${example.buyer}`), task.result + '. ' + nextStep());
            const other = key === 'id' ? 'joint' : 'id';
            if (!example.completed.has(other)) {
                action((example.requests[other] ? t('View ', 'Ver ') : t('Send ', 'Enviar ')) + requests[other].title.toLowerCase(), () => openRequest(other));
            }
            action(t('View conversation', 'Ver conversación'), () => showView(sms));
        } else {
            addLine('sample-form', t(`${name}’s secure link · Simulation`, `Enlace seguro de ${name} · Simulación`), task.file);
            action(t('Submit as ', 'Enviar como ') + name, () => openRequest(key, 'done'));
            if (state === 'sent') {
                action(t('Remind ', 'Recordar a ') + name, () => openRequest(key, 'reminded'));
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

    function filterBuyers() {
        const query = search.value.trim().toLowerCase();
        let count = 0;
        choices.forEach(button => {
            button.hidden = !button.textContent.toLowerCase().includes(query);
            if (!button.hidden) count++;
        });
        const noun = count === 1 ? t('customer', 'cliente') : t('customers', 'clientes');
        document.querySelector('.buyers-heading span').textContent = count + ' ' + noun;
        document.querySelector('.buyers [role="status"]').hidden = count > 0;
    }
    search.addEventListener('input', filterBuyers);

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
                return task.title + ' · ' + (state === 'sent' ? t('Sent to ', 'Enviado a ') : t('Reminder sent to ', 'Recordatorio enviado a ')) + person + '.';
            });
            let detail = example[view.dataset.field];
            if (updates.length) {
                const waiting = Object.keys(example.requests).filter(key => !example.completed.has(key));
                const reminders = waiting.map(key => t('Remind ', 'Recordar a ') + example[requests[key].person]
                    + t(' about the ', ' que falta la ') + requests[key].title.toLowerCase() + '.');
                const content = {
                    note: updates.join(' '),
                    assist: [...reminders, nextStep()].join(' '),
                    tools: t('Open a checklist request to review its messages and submission status. ', 'Abre una solicitud de la lista para revisar los mensajes y el estado del envío. ') + nextStep()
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
        [t('Lead follow-up', 'Seguimiento'), 5800, () => selectBuyer('lead')],
        [t('Test drive', 'Prueba de manejo'), 5800, () => selectBuyer('visit')],
        [t('Document collection', 'Documentos'), 5800, () => selectBuyer('docs')],
        [t('License request', 'Pedir licencia'), 3400, () => openRequest('id', 'sent', true)],
        [t('Buyer reminder', 'Recordatorio'), 3200, () => openRequest('id', 'reminded', true)],
        [t('License verified', 'Licencia verificada'), 6000, () => openRequest('id', 'done', true)],
        [t('Credit application', 'Solicitud de crédito'), 3600, () => openRequest('joint', 'sent', true)],
        [t('Co-buyer reminder', 'Recordatorio al cocomprador'), 3400, () => openRequest('joint', 'reminded', true)],
        [t('Application received', 'Solicitud recibida'), 6000, () => openRequest('joint', 'done', true)]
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
        control.textContent = finished ? t('Replay demo', 'Repetir demo') : t('Play demo', 'Ver demo');
        stage.textContent = finished ? t('Demo complete', 'Fin de la demo') : t('Explore the inbox', 'Explora los mensajes');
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
        preview.style.setProperty('--tour-progress', (scene + 1) / scenes.length);
        render();
        remaining = duration;
        syncTour();
    }

    // Preserve the time left in the current scene when paused or out of view.
    function syncTour() {
        if (!touring) return;
        const running = visible && !document.hidden && !paused;
        control.textContent = paused ? t('Resume demo', 'Continuar') : t('Pause demo', 'Pausar');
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
            filterBuyers();
            Object.values(examples).forEach(resetDeal);
            scene = -1;
            remaining = 0;
            touring = true;
            paused = false;
        }
        syncTour();
    });

    // Reading the checklist pauses the current scene. Editing it takes over.
    preview.querySelector('.task-jump').addEventListener('click', () => {
        if (touring) {
            paused = true;
            syncTour();
        }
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
