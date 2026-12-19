window.AstroLicenses = (() => {
  const el = id => document.getElementById(id);
  const params = new URLSearchParams(location.hash.slice(1));
  const invitation = params.get('activar');
  const pendingKey = 'astro-studio-invitation';
  if (invitation && /^[a-f0-9]{48}$/i.test(invitation)) {
    el('activationCode').value = invitation;
    try { sessionStorage.setItem(pendingKey, invitation); } catch {}
    history.replaceState(null, '', location.pathname + location.search);
  }

  function bind(client, reload) {
    async function rpc(name, args) {
      const { data, error } = await client.rpc('astro_studio_' + name, args);
      if (error) throw error;
      return data;
    }

    const issuedStatus = new Map();
    const activationDeadline = value => value
      ? new Intl.DateTimeFormat('es-CR', {
        dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Costa_Rica'
      }).format(new Date(value)) + ' (Costa Rica)'
      : 'Sin fecha límite';

    async function showList() {
      const rows = await rpc('license_list');
      const root = el('licenseRows');
      root.replaceChildren();
      for (const item of rows) {
        const status = issuedStatus.get(item.id);
        if (status) status.textContent = item.state + ' · ' + activationDeadline(item.redeem_before);
        const row = document.createElement('li');
        const date = value => value ? new Intl.DateTimeFormat('es-CR').format(new Date(value)) : '—';
        row.textContent = [item.kind, item.email || 'Sin correo asignado', item.state,
          'Emitida ' + date(item.issued_at), 'Código hasta ' + date(item.redeem_before),
          'Activada ' + date(item.activated_at), 'Vigencia hasta ' + date(item.valid_until)].join(' · ');
        if (['Pendiente', 'Activada'].includes(item.state)) {
          const button = document.createElement('button');
          button.textContent = 'Revocar';
          button.onclick = () => {
            if (confirm('¿Revocar esta invitación o licencia?')) {
              run(button, 'adminStatus', async () => {
                await rpc('revoke', {p_id: item.id});
                await showList();
              });
            }
          };
          row.append(button);
        }
        root.append(row);
      }
    }

    async function run(button, message, action) {
      button.disabled = true;
      el(message).textContent = '';
      try { await action(); }
      catch { el(message).textContent = 'No se pudo completar la operación. Revisa los datos e inténtalo nuevamente.'; }
      finally { button.disabled = false; }
    }

    el('activateForm').onsubmit = event => {
      event.preventDefault();
      run(el('activateButton'), 'activateStatus', async () => {
        const code = el('activationCode').value.trim();
        if (!await rpc('redeem', {p_code: code})) {
          el('activateStatus').textContent = 'El código no está disponible para esta cuenta. Verifica el correo de la invitación y su vigencia.';
          return;
        }
        el('activationCode').value = '';
        try { sessionStorage.removeItem(pendingKey); } catch {}
        await reload();
      });
    };

    function renderIssuedCards(issued, deadline) {
      const root = el('issuedLinks');
      root.replaceChildren();
      issuedStatus.clear();
      root.hidden = issued.length === 0;
      issued.forEach((item, index) => {
        const preview = new URL('./regalo.html', location.href);
        const url = new URL(preview);
        url.hash = 'activar=' + item.code;
        const message = '¡Feliz Navidad! Te regalo una agenda personalizada para 2027. Abre tu tarjeta para descubrirla. Con mucho cariño, Lili.\n\n' + url.href;
        const row = document.createElement('li');
        const label = document.createElement('strong');
        label.textContent = item.email || 'Invitación ' + (index + 1);
        const status = document.createElement('p');
        status.textContent = 'Pendiente · ' + activationDeadline(deadline);
        issuedStatus.set(item.id, status);
        const actions = document.createElement('div');
        actions.className = 'gift-actions';
        const input = document.createElement('textarea');
        input.readOnly = true;
        input.hidden = true;
        input.setAttribute('aria-label', 'Texto para copiar de ' + label.textContent);

        function link(title, href, newTab) {
          const element = document.createElement('a');
          element.textContent = title;
          element.href = href;
          if (newTab) {
            element.target = '_blank';
            element.rel = 'noopener noreferrer';
          }
          actions.append(element);
        }

        function copy(title, value, confirmation) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = title;
          button.setAttribute('aria-label', title + ' de ' + label.textContent);
          button.onclick = async () => {
            try {
              await navigator.clipboard.writeText(value);
              el('copyStatus').textContent = confirmation + ' · ' + label.textContent;
              button.textContent = confirmation + ' ✓';
            } catch {
              input.value = value;
              input.hidden = false;
              input.focus();
              input.select();
              el('copyStatus').textContent = 'Selecciona Copiar para guardar el texto.';
            }
          };
          actions.append(button);
        }

        link('Vista previa', preview.href, true);
        copy('Copiar enlace', url.href, 'Enlace copiado');
        link('Compartir por WhatsApp', 'https://wa.me/?text=' + encodeURIComponent(message), true);
        const recipient = encodeURIComponent(item.email || '').replace('%40', '@');
        link('Compartir por correo', 'mailto:' + recipient + '?subject='
          + encodeURIComponent('Tu regalo de Navidad · LillyTech Astro Studio')
          + '&body=' + encodeURIComponent(message), false);
        copy('Copiar mensaje', message, 'Mensaje copiado');
        row.append(label, status, actions, input);
        root.append(row);
      });
      el('copyStatus').textContent = '';
    }

    el('issueForm').onsubmit = event => {
      event.preventDefault();
      run(el('issueButton'), 'adminStatus', async () => {
        const emails = el('inviteEmails').value.split(/\s*[,;\n]\s*/).map(email => email.trim()).filter(Boolean);
        const expiration = el('inviteExpiry').value;
        const validity = el('inviteValidity').value;
        if (emails.length > 100) throw Error();
        const kind = el('inviteKind').value;
        const deadline = expiration ? new Date(expiration).toISOString() : null;
        const issued = await rpc('issue', {
          p_kind: kind,
          p_emails: emails.length ? emails : Array(Number(el('inviteCount').value)).fill(null),
          p_redeem_before: deadline,
          p_valid_days: validity ? Number(validity) : null
        });
        renderIssuedCards(issued, deadline);
        try {
          await showList();
          el('adminStatus').textContent = 'Tarjetas listas para compartir. Guarda los enlaces antes de recargar o cerrar sesión.';
        } catch {
          el('adminStatus').textContent = 'Tarjetas listas para compartir. Pulsa Actualizar licencias para consultar el estado del servidor.';
        }
      });
    };

    el('licenseAdmin').ontoggle = () => {
      if (el('licenseAdmin').open) run(el('refreshLicenses'), 'adminStatus', showList);
    };
    el('refreshLicenses').onclick = () => run(el('refreshLicenses'), 'adminStatus', showList);

    return {
      reset() {
        el('activate').hidden = true;
        el('licenseAdmin').hidden = true;
        el('licenseAdmin').open = false;
        renderIssuedCards([], null);
        el('inviteEmails').value = '';
        el('licenseRows').replaceChildren();
        el('activateStatus').textContent = '';
        el('adminStatus').textContent = '';
      },
      async check() {
        const access = await rpc('access');
        el('licenseAdmin').hidden = !access.owner;
        el('activate').hidden = access.licensed;
        if (!access.licensed && !el('activationCode').value) {
          try { el('activationCode').value = sessionStorage.getItem(pendingKey) || ''; } catch {}
        }
        return access.licensed;
      }
    };
  }

  return { bind };
})();
