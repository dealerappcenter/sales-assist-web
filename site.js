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
            vehicle: 'Silver SUV · Active lead',
            note: 'Alex asked about the silver SUV and is free tomorrow afternoon. A time for the test drive is still open.',
            assist: 'Offer Alex two test drive times tomorrow afternoon and ask which one works best.',
            tools: 'Vehicle availability checked. The next step is to schedule Alex’s test drive.'
        },
        visit: {
            completed: new Set(['interest', 'appointment']),
            vehicle: 'Blue sedan · Appointment set',
            note: 'Jordan confirmed a test drive for tomorrow at 3 PM. A reminder is scheduled.',
            assist: 'Have the blue sedan ready before 3 PM. Include the showroom entrance and parking directions in the reminder.',
            tools: 'Appointment confirmed for tomorrow at 3 PM. The calendar and reminder are up to date.'
        },
        docs: {
            completed: new Set(['interest', 'appointment', 'id', 'trade', 'credit']),
            vehicle: 'White crossover · Documents',
            note: 'Casey uploaded a driver’s license through the secure link. The verified ID is in the digital deal jacket.',
            assist: 'Confirm receipt with Casey and check the deal jacket for any remaining documents before the F&I handoff.',
            tools: 'ID scan complete. Open the deal jacket in your CRM to check for insurance and signatures.'
        }
    };
    const search = document.querySelector('.buyers input');
    const views = preview.querySelectorAll('.channels button, .tools');
    const info = preview.querySelector('#sample-info');
    const messages = preview.querySelector('#messages');
    let example = examples.lead;

    const checklist = document.querySelector('#dealer-checklist');
    const steps = [...checklist.querySelectorAll('input')];
    const progress = checklist.querySelector('progress');
    progress.max = steps.length;

    function updateChecklist() {
        steps.forEach(step => {
            step.checked = example.completed.has(step.value);
        });
        progress.value = example.completed.size;
        checklist.querySelector('#completed').textContent = progress.value + ' / ' + steps.length;
        const next = steps.find(step => !step.checked);
        checklist.querySelector('.dealer-next').textContent = next
            ? 'Up next · ' + next.labels[0].textContent
            : 'All steps complete';
    }

    steps.forEach(step => step.addEventListener('change', () => {
        if (step.checked) example.completed.add(step.value);
        else example.completed.delete(step.value);
        updateChecklist();
    }));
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

    const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
            observer.disconnect();
            play();
        }
    });
    observer.observe(preview);

    function showView(view) {
        views.forEach(button => button.setAttribute('aria-pressed', String(button === view)));
        messages.hidden = view.getAttribute('aria-controls') !== 'messages';
        info.hidden = !messages.hidden;
        if (messages.hidden) {
            info.querySelector('h3').textContent = view.textContent;
            info.querySelector('p').textContent = example[view.dataset.field];
        } else {
            play();
        }
    }

    views.forEach(view => view.addEventListener('click', () => showView(view)));

    choices.forEach(choice => {
        choice.addEventListener('click', () => {
            choices.forEach(button => {
                const selected = choice === button;
                button.setAttribute('aria-pressed', String(selected));
                document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
            });
            example = examples[choice.getAttribute('aria-controls')];
            updateChecklist();
            preview.querySelector('#buyer').textContent = choice.querySelector('b').textContent;
            preview.querySelector('#vehicle').textContent = example.vehicle;
            showView(preview.querySelector('[aria-controls="messages"]'));
        });
    });
    replay.addEventListener('click', play);
}

function showPlatform() {
    if (location.hash === '#platform') document.querySelector('#platform').open = true;
}
window.addEventListener('hashchange', showPlatform);
showPlatform();
