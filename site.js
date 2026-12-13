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
        if (!motion.matches) return;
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

    choices.forEach(choice => {
        choice.addEventListener('click', () => {
            choices.forEach(button => {
                const selected = choice === button;
                button.setAttribute('aria-pressed', String(selected));
                document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
            });
            play();
        });
    });
    replay.addEventListener('click', play);
}

function showPlatform() {
    if (location.hash === '#platform') document.querySelector('#platform').open = true;
}
window.addEventListener('hashchange', showPlatform);
showPlatform();
