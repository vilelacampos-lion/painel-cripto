# Prova de autoria e data

- `manifesto-2026-12-01.txt`: SHA-256 de cada arquivo do repositório no commit indicado, com titular e data.
- `manifesto-2026-12-01.txt.ots`: carimbo de tempo OpenTimestamps do manifesto, registrado nos calendários públicos
  (alice e bob, opentimestamps.org) em 01/12/2026 e ancorado na blockchain do Bitcoin poucas horas depois.

Para verificar: abra https://opentimestamps.org, solte o arquivo `.ots` e depois o `manifesto-2026-12-01.txt`.
O site confirma a data e o bloco do Bitcoin em que o registro foi gravado. Qualquer alteração em um único
caractere do manifesto (ou de um arquivo listado nele) muda o hash e invalida a prova.
