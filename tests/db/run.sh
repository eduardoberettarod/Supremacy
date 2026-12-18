#!/usr/bin/env bash
# Testes da migration 20261218_recurring_expenses.sql num Postgres DESCARTÁVEL (nunca no Supabase real).
# Cria o banco $DB com stubs do Supabase (auth.users/auth.uid()), as tabelas do seu schema, aplica a
# migration DUAS vezes (idempotência) e roda os testes de pagamento, movimentação, RLS e concorrência.
#   PGHOST=localhost PGPORT=5432 PGUSER=postgres bash tests/db/run.sh
PGHOST=${PGHOST:-localhost}; PGPORT=${PGPORT:-5432}; PGUSER=${PGUSER:-postgres}; DB=${DB:-supremacy_recurring_test}
case "$PGHOST" in *supabase*) echo "Recusado: aponte para um Postgres local descartável."; exit 1;; esac
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$HERE/../.."
admin="psql -h $PGHOST -p $PGPORT -U $PGUSER -v ON_ERROR_STOP=1 -q"
$admin -d postgres -c "drop database if exists $DB" -c "create database $DB" || exit 1
$admin -d $DB -f "$HERE/schema.stub.sql" || exit 1
$admin -d $DB -f "$ROOT/20261218_recurring_expenses.sql" >/dev/null 2>&1 || { echo "migration (1ª execução) falhou"; exit 1; }
$admin -d $DB -f "$ROOT/20261218_recurring_expenses.sql" >/dev/null 2>&1 || { echo "migration (2ª execução) falhou: não é idempotente"; exit 1; }
echo "migration aplicada duas vezes sem erro"

U1=11111111-1111-1111-1111-111111111111
U2=22222222-2222-2222-2222-222222222222
A1=aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa
A2=bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb
C1=cccccccc-cccc-cccc-cccc-cccccccccccc
E1=eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee
base="psql -h $PGHOST -p $PGPORT -U $PGUSER -d $DB -q -At"
as() { # as <uid> <sql>
  $base -c "set role authenticated" -c "select set_config('request.jwt.claim.sub','$1',false)" -c "$2" 2>&1 | grep -v '^set_config\|^$\|^[0-9a-f-]\{36\}$' ; }
pass=0; fail=0
check() { if [ "$2" = "$3" ]; then echo "PASS  $1"; pass=$((pass+1)); else echo "FAIL  $1  (esperado: $3 | obtido: $2)"; fail=$((fail+1)); fi; }

$base -c "truncate recurring_expense_occurrences, recurring_expenses, financial_transactions, financial_accounts, financial_categories, auth.users cascade" >/dev/null
$base -c "insert into auth.users values ('$U1'),('$U2')" \
 -c "insert into financial_accounts (id,user_id,name,account_type) values ('$A1','$U1','Conta','checking'),('$A2','$U2','Outra','checking')" \
 -c "insert into financial_categories (id,user_id,name,category_type) values ('$C1','$U1','Moradia','expense')" >/dev/null

# T1: criação sem conta (account_id NULL) com FK composta, como o app faz
r=$(as $U1 "insert into recurring_expenses (id,user_id,category_id,name,amount,frequency,start_date,next_due_date) values ('$E1','$U1','$C1','Internet',100,'monthly','2026-12-20','2026-12-20') returning payment_method")
check "T1 criar despesa sem conta (account_id NULL) + payment_method default" "$r" "boleto"

# T2: pagamento + repetição
r=$(as $U1 "select pay_recurring_expense('$E1','2026-12-20','2027-01-20',100)->>'next_due_date'")
check "T2 pagar avança next_due_date" "$r" "2027-01-20"
r=$(as $U1 "select pay_recurring_expense('$E1','2026-12-20','2027-01-20',100)" | grep -o ALREADY_PROCESSED | head -1)
check "T2b repetir o mesmo vencimento => ALREADY_PROCESSED" "$r" "ALREADY_PROCESSED"
r=$($base -c "select count(*) from recurring_expense_occurrences")
check "T2c uma única ocorrência" "$r" "1"

# T3: pagamento simultâneo (8 sessões)
$base -c "update recurring_expenses set next_due_date='2027-01-20' where id='$E1'" >/dev/null
for i in 1 2 3 4 5 6 7 8; do
  ( as $U1 "select 'OK:'||(pay_recurring_expense('$E1','2027-01-20','2027-02-20',100)->>'next_due_date')" > /tmp/pay.$i ) &
done; wait
ok=$(cat /tmp/pay.* | grep -c '^OK:'); dup=$(cat /tmp/pay.* | grep -c ALREADY_PROCESSED)
check "T3 pagamento simultâneo: 1 sucesso" "$ok" "1"
check "T3b pagamento simultâneo: 7 ALREADY_PROCESSED" "$dup" "7"
r=$($base -c "select count(*) from recurring_expense_occurrences where due_date='2027-01-20'")
check "T3c uma ocorrência por vencimento" "$r" "1"
rm -f /tmp/pay.*

# T4: registrar movimentação simultaneamente
OCC=$($base -c "select id from recurring_expense_occurrences where due_date='2027-01-20'")
for i in 1 2 3 4 5 6 7 8; do
  ( as $U1 "select (register_recurring_occurrence_transaction('$OCC','$A1','2027-01-20'))::text" > /tmp/tx.$i ) &
done; wait
n=$($base -c "select count(*) from financial_transactions where notes='recurring:$OCC'")
check "T4 8 chamadas simultâneas => 1 movimentação" "$n" "1"
ids=$(cat /tmp/tx.* | grep -o '"transaction_id": "[^"]*"' | sort -u | wc -l)
check "T4b todas devolvem o mesmo transaction_id" "$ids" "1"
created=$(cat /tmp/tx.* | grep -c '"created": true')
check "T4c exatamente 1 chamada criou" "$created" "1"
link=$($base -c "select (transaction_id = (select id from financial_transactions where notes='recurring:$OCC')) from recurring_expense_occurrences where id='$OCC'")
check "T4d vínculo gravado na ocorrência" "$link" "t"
rm -f /tmp/tx.*

# T5: repetição sequencial
r=$(as $U1 "select register_recurring_occurrence_transaction('$OCC','$A1','2027-01-20')->>'created'")
check "T5 repetir depois => created=false" "$r" "false"
n=$($base -c "select count(*) from financial_transactions")
check "T5b continua 1 movimentação" "$n" "1"

# T6: outro usuário
r=$(as $U2 "select register_recurring_occurrence_transaction('$OCC','$A2')" | grep -o NOT_FOUND | head -1)
check "T6 outro usuário não registra (RLS/NOT_FOUND)" "$r" "NOT_FOUND"
r=$(as $U2 "select count(*) from recurring_expenses")
check "T6b RLS: outro usuário não vê despesas" "$r" "0"
r=$(as $U2 "update recurring_expenses set amount=1 returning id" | wc -l)
check "T6c RLS: outro usuário não altera" "$r" "0"

# T7: conta de outro usuário / inexistente
OCC2=$($base -c "insert into recurring_expense_occurrences (user_id,recurring_expense_id,due_date,amount,status,paid_at) values ('$U1','$E1','2026-11-20',100,'paid',now()) returning id")
r=$(as $U1 "select register_recurring_occurrence_transaction('$OCC2','$A2')" | grep -o ACCOUNT_NOT_FOUND | head -1)
check "T7 conta de outro usuário => ACCOUNT_NOT_FOUND" "$r" "ACCOUNT_NOT_FOUND"
r=$($base -c "select count(*) from financial_transactions")
check "T7b nada criado em caso de erro" "$r" "1"

# T8: ocorrência não paga
OCC3=$($base -c "insert into recurring_expense_occurrences (user_id,recurring_expense_id,due_date,amount,status) values ('$U1','$E1','2026-10-20',100,'pending') returning id")
r=$(as $U1 "select register_recurring_occurrence_transaction('$OCC3','$A1')" | grep -o NOT_PAID | head -1)
check "T8 ocorrência pendente => NOT_PAID" "$r" "NOT_PAID"

# T9: índice único da marca barra duplicata direta
r=$($base -c "insert into financial_transactions (user_id,account_id,transaction_type,description,amount,notes) values ('$U1','$A1','expense','dup',1,'recurring:$OCC')" 2>&1 | grep -o 'duplicate key' | head -1)
check "T9 INSERT direto com a mesma marca é barrado pelo índice" "$r" "duplicate key"
r=$($base -c "insert into financial_transactions (user_id,account_id,transaction_type,description,amount,notes) values ('$U1','$A1','expense','a',1,'wishlist:x'),('$U1','$A1','expense','b',1,'wishlist:x') returning 1" 2>&1 | grep -c '^1$')
check "T9b outras marcas/notes continuam livres (índice parcial)" "$r" "2"

# T10: pagar de novo um vencimento já ligado não altera valor/data
$base -c "update recurring_expenses set next_due_date='2027-01-20', is_active=true where id='$E1'" >/dev/null
as $U1 "select pay_recurring_expense('$E1','2027-01-20','2027-02-20',999)" >/dev/null
r=$($base -c "select amount from recurring_expense_occurrences where id='$OCC'")
check "T10 ocorrência já ligada a movimentação não tem o valor sobrescrito" "$r" "100"

# T11: término encerra sozinho
$base -c "update recurring_expenses set next_due_date='2027-03-20', end_date='2027-03-31', is_active=true where id='$E1'" >/dev/null
r=$(as $U1 "select pay_recurring_expense('$E1','2027-03-20','2027-04-20',100)->>'is_active'")
check "T11 próxima data após end_date => is_active=false" "$r" "false"

# T12: anon
r=$($base -c "set role anon" -c "select pay_recurring_expense('$E1','2027-03-20','2027-04-20',100)" 2>&1 | grep -o 'permission denied' | head -1)
check "T12 anon não executa a função" "$r" "permission denied"

echo "---- $pass passaram, $fail falharam"
