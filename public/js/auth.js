document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('registerForm');
  if (!form) return;

  form.addEventListener('submit', (event) => {
    const password = document.getElementById('password').value;
    const confirmation = document.getElementById('confirmPassword').value;

    if (password !== confirmation) {
      event.preventDefault();
      alert('As senhas não coincidem.');
    }
  });
});
