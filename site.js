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

const choices = document.querySelectorAll('.choices button');
choices.forEach(choice => {
    choice.addEventListener('click', () => {
        choices.forEach(button => {
            const selected = choice === button;
            button.setAttribute('aria-pressed', String(selected));
            document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
        });
    });
});

function showPlatform() {
    if (location.hash === '#platform') document.querySelector('#platform').open = true;
}
window.addEventListener('hashchange', showPlatform);
showPlatform();
