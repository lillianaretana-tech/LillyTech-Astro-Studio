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

    async function showList() {
      const rows = await rpc('license_list');
      const root = el('licenseRows');
      root.replaceChildren();
      for (const item of rows) {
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

    el('issueForm').onsubmit = event => {
      event.preventDefault();
      run(el('issueButton'), 'adminStatus', async () => {
        const emails = el('inviteEmails').value.split(/\s*[,;\n]\s*/).map(email => email.trim()).filter(Boolean);
        const expiration = el('inviteExpiry').value;
        const validity = el('inviteValidity').value;
        if (emails.length > 100) throw Error();
        const issued = await rpc('issue', {
          p_kind: el('inviteKind').value,
          p_emails: emails.length ? emails : Array(Number(el('inviteCount').value)).fill(null),
          p_redeem_before: expiration ? new Date(expiration).toISOString() : null,
          p_valid_days: validity ? Number(validity) : null
        });
        el('issuedLinks').value = issued.map(item => {
          const url = new URL(el('inviteKind').value==='regalo'?'./regalo.html':'./', location.href);
          url.hash = 'activar=' + item.code;
          return [item.email, url.href].filter(Boolean).join(' · ');
        }).join('\n');
        await showList();
        el('adminStatus').textContent = 'Invitaciones emitidas. Copia los enlaces antes de cerrar esta sesión.';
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
        el('issuedLinks').value = '';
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
