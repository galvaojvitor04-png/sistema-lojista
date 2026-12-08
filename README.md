# 🛍️ LojistaPro - Sistema de Gestão & Frente de Caixa para Varejo

Sistema completo, moderno e intuitivo desenvolvido para pequenos e médios lojistas gerenciarem **Vendas**, **Frente de Caixa (PDV)**, **Estoque**, **Clientes** e **Finanças** com agilidade.

---

## 🚀 Como Iniciar o Sistema

### Opção 1: Via Servidor Local Node.js (Recomendado)

Abra o terminal na pasta do projeto e execute:

```bash
node server.js
```

Em seguida, abra o navegador em: [http://localhost:3000](http://localhost:3000)

*Observação: Não requer `npm install` de bibliotecas pesadas! O servidor usa módulos nativos do Node.js (`http`, `fs`, `path`) e persiste os dados automaticamente no arquivo `data/database.json`.*

### Opção 2: Acesso Direto (Sem Terminal)

Basta dar um duplo clique no arquivo:

```
public/index.html
```

O sistema funciona 100% de forma offline utilizando `LocalStorage` com suporte para exportação e importação de backups em formato JSON.

---

## ⚡ Principais Funcionalidades

### 1. 🛒 Frente de Caixa (PDV Ágil)

* **Atalhos Rápidos de Teclado**:
  * `F2`: Foco imediato na busca de produtos / leitor de código de barras.
  * `F4`: Abrir tela de recebimento e finalização de venda.
  * `Esc`: Fechar modais abertos.
* **Leitor de Código de Barras (EAN/SKU)**: Compatível com qualquer leitor USB ou digitação manual com busca instantânea.
* **Filtro Rápido por Categorias**: Roupas, Calçados, Acessórios, Eletrônicos, Cosméticos, etc.
* **Descontos Flexíveis**: Aplicação de desconto em valor (R$) ou percentual no carrinho.
* **Múltiplas Formas de Pagamento**:
  * **Dinheiro**: Com cálculo automático do troco em tempo real.
  * **PIX**: Gera chave cadastrada e código Pix Copia-e-Cola automaticamente.
  * **Cartão de Crédito**: Seleção de parcelamento (1x a 6x).
  * **Cartão de Débito**.
* **Impressão de Cupom Térmico Não Fiscal**: Padrão de 80mm / 58mm formatado para impressoras térmicas ou salvamento em PDF.

### 2. 📦 Controle de Produtos & Estoque

* **Cadastro Completo**: Nome, Código de barras, Categoria, Unidade de medida, Preço de Custo e Preço de Venda.
* **Cálculo Automático de Margem de Lucro**: Visualize o lucro em R$ e a margem percentual em tempo real durante o cadastro.
* **Gerador Automático de Código de Barras**: Cria códigos EAN com 1 clique.
* **Ajuste Rápido de Estoque**: Botão `+/- Ajustar` para entradas e saídas de inventário com histórico do motivo.
* **Alertas Inteligentes**: Badges visuais destacando produtos com estoque baixo ou esgotado.

### 3. 👥 Gestão de Clientes & CRM

* Cadastro completo com Nome, CPF/CNPJ, Telefone, E-mail e Cidade.
* **Botão Direto para WhatsApp**: Inicia uma conversa com o cliente no WhatsApp com mensagem de saudação pronta com apenas 1 clique.
* Histórico de compras individual e total acumulado por cliente.

### 4. 📊 Histórico de Vendas & Caixa

* Histórico completo com filtros por período (Hoje, 7 dias, 30 dias) e forma de pagamento.
* **Reimpressão de Cupons**: Reemita o comprovante de qualquer venda passada.
* **Estorno Seguro**: Cancelamento de vendas com devolução automática das mercadorias ao estoque da loja.
* **Fechamento de Caixa do Dia**: Resumo financeiro detalhado com apuração de dinheiro em gaveta, PIX, cartões e lucro líquido.

### 5. 📈 Dashboard Gerencial

* Indicadores Chave de Desempenho (KPIs):
  * Faturamento de Hoje e Lucro Real.
  * Faturamento do Mês.
  * Ticket Médio por Venda.
  * Total de produtos com estoque crítico.
* Gráfico de evolução de vendas diárias.
* Gráfico de participação por forma de pagamento.
* Ranking dos 5 produtos mais vendidos.

### 6. ⚙️ Configurações & Backup

* Personalização do Nome da Loja, CNPJ, Telefone, Endereço e Mensagem do Cupom.
* Definição da Chave PIX padrão.
* **Backup Completo em JSON**: Exporte todos os dados com um clique para guardar em local seguro e restaure a qualquer momento.

---

## 📁 Estrutura do Projeto

```
sistema-lojista/
├── data/
│   └── database.json          # Persistência local no servidor
├── public/
│   ├── css/
│   │   └── style.css          # Estilos do cupom térmico e layout
│   ├── js/
│   │   ├── app.js             # Controlador geral e roteamento de abas
│   │   ├── clientes.js        # Módulo de clientes e WhatsApp
│   │   ├── configuracoes.js   # Módulo de configurações e backup
│   │   ├── dashboard.js       # Gráficos e indicadores financeiros
│   │   ├── data.js            # Banco de dados local e dados de exemplo
│   │   ├── pdv.js             # Lógica completa da frente de caixa
│   │   ├── produtos.js        # Módulo de estoque e catálogo
│   │   └── vendas.js          # Histórico e fechamento de caixa
│   └── index.html             # Interface responsiva moderna
├── package.json               # Metadados e script npm start
├── server.js                  # Servidor HTTP nativo Node.js
└── README.md                  # Manual do sistema
```
