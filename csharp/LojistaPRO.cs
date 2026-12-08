using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Printing;
using System.IO;
using System.Text;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace LojistaPRO
{
    internal static class Program
    {
        [STAThread]
        private static int Main(string[] args)
        {
            if (args != null && args.Length > 0)
            {
                return ExecutarModoCLI(args);
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new PainelLojistaForm());
            return 0;
        }

        private static int ExecutarModoCLI(string[] args)
        {
            Console.OutputEncoding = Encoding.UTF8;
            JavaScriptSerializer json = new JavaScriptSerializer();
            json.MaxJsonLength = int.MaxValue;

            string comando = args[0].Trim().ToLowerInvariant();

            try
            {
                if (comando == "--info")
                {
                    var info = new Dictionary<string, object>();
                    info["engine"] = "C# (.NET Framework " + Environment.Version.ToString() + ")";
                    info["maquina"] = Environment.MachineName;
                    info["usuario"] = Environment.UserName;
                    info["sistema"] = Environment.OSVersion.VersionString;
                    info["impressoras"] = ListarImpressoras();
                    info["ativo"] = true;
                    Console.WriteLine(json.Serialize(info));
                    return 0;
                }

                if (comando == "--impressoras")
                {
                    Console.WriteLine(json.Serialize(ListarImpressoras()));
                    return 0;
                }

                if (comando == "--imprimir")
                {
                    if (args.Length < 2)
                    {
                        Console.WriteLine(json.Serialize(CriarErro("Informe o caminho do arquivo de texto para impressao.")));
                        return 1;
                    }

                    string caminhoTexto = args[1];
                    string impressora = args.Length >= 3 ? args[2] : "";

                    if (!File.Exists(caminhoTexto))
                    {
                        Console.WriteLine(json.Serialize(CriarErro("Arquivo de cupom nao encontrado: " + caminhoTexto)));
                        return 1;
                    }

                    string conteudo = File.ReadAllText(caminhoTexto, Encoding.UTF8);
                    string usada = ImprimirTexto(conteudo, impressora);

                    var ok = new Dictionary<string, object>();
                    ok["success"] = true;
                    ok["impressora"] = usada;
                    Console.WriteLine(json.Serialize(ok));
                    return 0;
                }

                if (comando == "--relatorio-csv")
                {
                    if (args.Length < 3)
                    {
                        Console.WriteLine(json.Serialize(CriarErro("Uso: --relatorio-csv <database.json> <saida.csv>")));
                        return 1;
                    }

                    string dbPath = args[1];
                    string csvPath = args[2];
                    int qtdVendas = GerarRelatorioCSV(dbPath, csvPath);

                    var ok = new Dictionary<string, object>();
                    ok["success"] = true;
                    ok["arquivo"] = csvPath;
                    ok["vendas"] = qtdVendas;
                    Console.WriteLine(json.Serialize(ok));
                    return 0;
                }

                Console.WriteLine(json.Serialize(CriarErro("Comando desconhecido: " + comando)));
                return 1;
            }
            catch (Exception ex)
            {
                Console.WriteLine(json.Serialize(CriarErro(ex.Message)));
                return 1;
            }
        }

        private static Dictionary<string, object> CriarErro(string msg)
        {
            var err = new Dictionary<string, object>();
            err["success"] = false;
            err["error"] = msg;
            return err;
        }

        public static List<string> ListarImpressoras()
        {
            var lista = new List<string>();
            foreach (string nome in PrinterSettings.InstalledPrinters)
            {
                lista.Add(nome);
            }
            return lista;
        }

        public static string ImprimirTexto(string texto, string nomeImpressora)
        {
            PrintDocument doc = new PrintDocument();
            if (!string.IsNullOrEmpty(nomeImpressora))
            {
                doc.PrinterSettings.PrinterName = nomeImpressora;
            }

            if (!doc.PrinterSettings.IsValid)
            {
                throw new InvalidOperationException("Impressora invalida ou indisponivel: " + doc.PrinterSettings.PrinterName);
            }

            string[] linhas = texto.Replace("\r\n", "\n").Split('\n');
            int linhaAtual = 0;

            doc.DocumentName = "LojistaPRO - Cupom";
            doc.PrintPage += delegate(object sender, PrintPageEventArgs e)
            {
                Font fonte = new Font("Courier New", 9.0f, FontStyle.Regular);
                float alturaLinha = fonte.GetHeight(e.Graphics);
                float x = 10;
                float y = 10;

                while (linhaAtual < linhas.Length)
                {
                    if (y + alturaLinha > e.MarginBounds.Bottom && y > 10)
                    {
                        e.HasMorePages = true;
                        return;
                    }

                    e.Graphics.DrawString(linhas[linhaAtual], fonte, Brushes.Black, x, y);
                    y += alturaLinha;
                    linhaAtual++;
                }

                e.HasMorePages = false;
                fonte.Dispose();
            };

            doc.Print();
            return doc.PrinterSettings.PrinterName;
        }

        public static int GerarRelatorioCSV(string dbPath, string csvPath)
        {
            if (!File.Exists(dbPath))
            {
                throw new FileNotFoundException("Banco de dados nao encontrado em: " + dbPath);
            }

            string rawJson = File.ReadAllText(dbPath, Encoding.UTF8);
            JavaScriptSerializer serializer = new JavaScriptSerializer();
            serializer.MaxJsonLength = int.MaxValue;

            var data = serializer.Deserialize<Dictionary<string, object>>(rawJson);
            StringBuilder sb = new StringBuilder();

            sb.AppendLine("ID_VENDA;DATA;CLIENTE;PAGAMENTO;STATUS;SUBTOTAL;DESCONTO;TOTAL;LUCRO");

            int count = 0;
            if (data != null && data.ContainsKey("vendas") && data["vendas"] is System.Collections.ArrayList)
            {
                var vendas = (System.Collections.ArrayList)data["vendas"];
                foreach (object obj in vendas)
                {
                    var v = obj as Dictionary<string, object>;
                    if (v == null) continue;

                    string id = ObterTexto(v, "id");
                    string dataVenda = ObterTexto(v, "data");
                    string cliente = ObterTexto(v, "clienteNome").Replace(";", ",");
                    string forma = ObterTexto(v, "formaPagamento");
                    string status = ObterTexto(v, "status");
                    decimal subtotal = ObterDecimal(v, "subtotal");
                    decimal desconto = ObterDecimal(v, "desconto");
                    decimal total = ObterDecimal(v, "total");
                    decimal lucro = ObterDecimal(v, "lucro");

                    sb.AppendLine(string.Format("{0};{1};{2};{3};{4};{5:F2};{6:F2};{7:F2};{8:F2}",
                        id, dataVenda, cliente, forma, status, subtotal, desconto, total, lucro));
                    count++;
                }
            }

            string dir = Path.GetDirectoryName(csvPath);
            if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir))
            {
                Directory.CreateDirectory(dir);
            }

            File.WriteAllText(csvPath, sb.ToString(), new UTF8Encoding(true));
            return count;
        }

        public static string ObterTexto(Dictionary<string, object> dict, string key)
        {
            if (dict != null && dict.ContainsKey(key) && dict[key] != null)
            {
                return dict[key].ToString();
            }
            return "";
        }

        public static decimal ObterDecimal(Dictionary<string, object> dict, string key)
        {
            if (dict != null && dict.ContainsKey(key) && dict[key] != null)
            {
                decimal val;
                if (decimal.TryParse(dict[key].ToString(), System.Globalization.NumberStyles.Any, System.Globalization.CultureInfo.InvariantCulture, out val))
                {
                    return val;
                }
            }
            return 0m;
        }
    }

    public class PainelLojistaForm : Form
    {
        private Label lblLoja;
        private Label lblProdutos;
        private Label lblEstoqueBaixo;
        private Label lblVendas;
        private Label lblFaturamento;
        private Label lblStatusServidor;
        private ComboBox cboImpressoras;
        private Button btnIniciar;
        private Button btnParar;
        private Process servidorProcess;
        private string baseDir;

        public PainelLojistaForm()
        {
            baseDir = AppDomain.CurrentDomain.BaseDirectory;
            InicializarComponentes();
            CarregarDados();
            CarregarImpressoras();
        }

        private void InicializarComponentes()
        {
            this.Text = "LojistaPRO - Painel Nativo Windows (C# / .NET)";
            this.Size = new Size(640, 480);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.FormBorderStyle = FormBorderStyle.FixedSingle;
            this.MaximizeBox = false;
            this.BackColor = Color.FromArgb(248, 250, 252);
            this.Font = new Font("Segoe UI", 9.5f);

            Panel header = new Panel();
            header.Dock = DockStyle.Top;
            header.Height = 76;
            header.BackColor = Color.FromArgb(37, 99, 235);

            Label titulo = new Label();
            titulo.Text = "LojistaPRO";
            titulo.ForeColor = Color.White;
            titulo.Font = new Font("Segoe UI", 18f, FontStyle.Bold);
            titulo.Location = new Point(20, 12);
            titulo.AutoSize = true;

            lblLoja = new Label();
            lblLoja.Text = "Sistema de Gestao e PDV • Modulo C# (.NET Framework)";
            lblLoja.ForeColor = Color.FromArgb(219, 234, 254);
            lblLoja.Font = new Font("Segoe UI", 9.5f);
            lblLoja.Location = new Point(22, 46);
            lblLoja.AutoSize = true;

            header.Controls.Add(titulo);
            header.Controls.Add(lblLoja);
            this.Controls.Add(header);

            // Cards de Resumo
            lblProdutos = CriarCard("Produtos Cadastrados", "0", 20, 96, Color.FromArgb(30, 41, 59));
            lblEstoqueBaixo = CriarCard("Estoque Baixo", "0 itens", 172, 96, Color.FromArgb(217, 119, 6));
            lblVendas = CriarCard("Vendas Concluidas", "0", 324, 96, Color.FromArgb(37, 99, 235));
            lblFaturamento = CriarCard("Faturamento Total", "R$ 0,00", 476, 96, Color.FromArgb(22, 163, 74));

            // Grupo Servidor Web
            GroupBox grpServidor = new GroupBox();
            grpServidor.Text = "Controle do Servidor Web & PDV";
            grpServidor.Location = new Point(20, 195);
            grpServidor.Size = new Size(584, 105);
            grpServidor.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);

            lblStatusServidor = new Label();
            lblStatusServidor.Text = "Status: Aguardando inicializacao";
            lblStatusServidor.Location = new Point(16, 28);
            lblStatusServidor.AutoSize = true;
            lblStatusServidor.Font = new Font("Segoe UI", 9.5f);
            lblStatusServidor.ForeColor = Color.FromArgb(100, 116, 139);

            btnIniciar = new Button();
            btnIniciar.Text = "Iniciar Servidor e Abrir PDV";
            btnIniciar.Location = new Point(16, 56);
            btnIniciar.Size = new Size(210, 34);
            btnIniciar.BackColor = Color.FromArgb(22, 163, 74);
            btnIniciar.ForeColor = Color.White;
            btnIniciar.FlatStyle = FlatStyle.Flat;
            btnIniciar.FlatAppearance.BorderSize = 0;
            btnIniciar.Click += delegate { IniciarServidor(); };

            btnParar = new Button();
            btnParar.Text = "Parar Servidor";
            btnParar.Location = new Point(236, 56);
            btnParar.Size = new Size(130, 34);
            btnParar.BackColor = Color.FromArgb(220, 38, 38);
            btnParar.ForeColor = Color.White;
            btnParar.FlatStyle = FlatStyle.Flat;
            btnParar.FlatAppearance.BorderSize = 0;
            btnParar.Enabled = false;
            btnParar.Click += delegate { PararServidor(); };

            Button btnAtualizar = new Button();
            btnAtualizar.Text = "Atualizar Dados";
            btnAtualizar.Location = new Point(376, 56);
            btnAtualizar.Size = new Size(190, 34);
            btnAtualizar.BackColor = Color.FromArgb(226, 232, 240);
            btnAtualizar.ForeColor = Color.FromArgb(15, 23, 42);
            btnAtualizar.FlatStyle = FlatStyle.Flat;
            btnAtualizar.FlatAppearance.BorderSize = 0;
            btnAtualizar.Click += delegate { CarregarDados(); };

            grpServidor.Controls.Add(lblStatusServidor);
            grpServidor.Controls.Add(btnIniciar);
            grpServidor.Controls.Add(btnParar);
            grpServidor.Controls.Add(btnAtualizar);
            this.Controls.Add(grpServidor);

            // Grupo Recursos Nativos C#
            GroupBox grpNativo = new GroupBox();
            grpNativo.Text = "Recursos Nativos Windows (C#)";
            grpNativo.Location = new Point(20, 312);
            grpNativo.Size = new Size(584, 115);
            grpNativo.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);

            Label lblImp = new Label();
            lblImp.Text = "Impressora Termica / Padrao:";
            lblImp.Location = new Point(16, 28);
            lblImp.AutoSize = true;
            lblImp.Font = new Font("Segoe UI", 9f);

            cboImpressoras = new ComboBox();
            cboImpressoras.Location = new Point(16, 50);
            cboImpressoras.Size = new Size(260, 26);
            cboImpressoras.DropDownStyle = ComboBoxStyle.DropDownList;
            cboImpressoras.Font = new Font("Segoe UI", 9f);

            Button btnTestarImp = new Button();
            btnTestarImp.Text = "Imprimir Teste";
            btnTestarImp.Location = new Point(286, 48);
            btnTestarImp.Size = new Size(125, 30);
            btnTestarImp.BackColor = Color.FromArgb(37, 99, 235);
            btnTestarImp.ForeColor = Color.White;
            btnTestarImp.FlatStyle = FlatStyle.Flat;
            btnTestarImp.FlatAppearance.BorderSize = 0;
            btnTestarImp.Font = new Font("Segoe UI", 9f, FontStyle.Bold);
            btnTestarImp.Click += delegate { TestarImpressao(); };

            Button btnExportarCsv = new Button();
            btnExportarCsv.Text = "Exportar CSV (Excel)";
            btnExportarCsv.Location = new Point(420, 48);
            btnExportarCsv.Size = new Size(146, 30);
            btnExportarCsv.BackColor = Color.FromArgb(15, 23, 42);
            btnExportarCsv.ForeColor = Color.White;
            btnExportarCsv.FlatStyle = FlatStyle.Flat;
            btnExportarCsv.FlatAppearance.BorderSize = 0;
            btnExportarCsv.Font = new Font("Segoe UI", 9f, FontStyle.Bold);
            btnExportarCsv.Click += delegate { ExportarCSV(); };

            grpNativo.Controls.Add(lblImp);
            grpNativo.Controls.Add(cboImpressoras);
            grpNativo.Controls.Add(btnTestarImp);
            grpNativo.Controls.Add(btnExportarCsv);
            this.Controls.Add(grpNativo);

            this.FormClosing += delegate { PararServidor(); };
        }

        private Label CriarCard(string titulo, string valor, int x, int y, Color corValor)
        {
            Panel p = new Panel();
            p.Location = new Point(x, y);
            p.Size = new Size(140, 82);
            p.BackColor = Color.White;
            p.BorderStyle = BorderStyle.FixedSingle;

            Label lTit = new Label();
            lTit.Text = titulo;
            lTit.Location = new Point(10, 10);
            lTit.Size = new Size(120, 18);
            lTit.Font = new Font("Segoe UI", 8f, FontStyle.Bold);
            lTit.ForeColor = Color.FromArgb(100, 116, 139);

            Label lVal = new Label();
            lVal.Text = valor;
            lVal.Location = new Point(10, 36);
            lVal.Size = new Size(120, 30);
            lVal.Font = new Font("Segoe UI", 13f, FontStyle.Bold);
            lVal.ForeColor = corValor;

            p.Controls.Add(lTit);
            p.Controls.Add(lVal);
            this.Controls.Add(p);
            return lVal;
        }

        private void CarregarDados()
        {
            string dbPath = Path.Combine(baseDir, "data", "database.json");
            if (!File.Exists(dbPath))
            {
                lblStatusServidor.Text = "Status: Base local sera criada ao abrir o PDV.";
                return;
            }

            try
            {
                string raw = File.ReadAllText(dbPath, Encoding.UTF8);
                JavaScriptSerializer js = new JavaScriptSerializer();
                js.MaxJsonLength = int.MaxValue;
                var data = js.Deserialize<Dictionary<string, object>>(raw);

                if (data.ContainsKey("config") && data["config"] is Dictionary<string, object>)
                {
                    var cfg = (Dictionary<string, object>)data["config"];
                    string nome = Program.ObterTexto(cfg, "nomeLoja");
                    if (!string.IsNullOrEmpty(nome))
                    {
                        lblLoja.Text = nome + " • Painel Nativo C# (.NET)";
                    }
                }

                int totalProd = 0;
                int baixoEstoque = 0;
                if (data.ContainsKey("produtos") && data["produtos"] is System.Collections.ArrayList)
                {
                    var prods = (System.Collections.ArrayList)data["produtos"];
                    totalProd = prods.Count;
                    foreach (object obj in prods)
                    {
                        var pr = obj as Dictionary<string, object>;
                        if (pr == null) continue;
                        decimal est = Program.ObterDecimal(pr, "estoque");
                        decimal min = Program.ObterDecimal(pr, "estoqueMinimo");
                        if (est <= min) baixoEstoque++;
                    }
                }

                int totalVendas = 0;
                decimal faturamento = 0m;
                if (data.ContainsKey("vendas") && data["vendas"] is System.Collections.ArrayList)
                {
                    var vendas = (System.Collections.ArrayList)data["vendas"];
                    foreach (object obj in vendas)
                    {
                        var v = obj as Dictionary<string, object>;
                        if (v == null) continue;
                        if (Program.ObterTexto(v, "status") != "CANCELADA")
                        {
                            totalVendas++;
                            faturamento += Program.ObterDecimal(v, "total");
                        }
                    }
                }

                lblProdutos.Text = totalProd.ToString();
                lblEstoqueBaixo.Text = baixoEstoque.ToString() + " itens";
                lblVendas.Text = totalVendas.ToString();
                lblFaturamento.Text = "R$ " + faturamento.ToString("N2");
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erro ao ler database.json: " + ex.Message, "LojistaPRO C#", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }

        private void CarregarImpressoras()
        {
            cboImpressoras.Items.Clear();
            foreach (string imp in Program.ListarImpressoras())
            {
                cboImpressoras.Items.Add(imp);
            }
            if (cboImpressoras.Items.Count > 0)
            {
                cboImpressoras.SelectedIndex = 0;
            }
        }

        private void IniciarServidor()
        {
            try
            {
                string scriptPath = Path.Combine(baseDir, "LojistaPRO.js");
                if (!File.Exists(scriptPath))
                {
                    scriptPath = Path.Combine(baseDir, "server.js");
                }

                if (servidorProcess == null || servidorProcess.HasExited)
                {
                    ProcessStartInfo psi = new ProcessStartInfo();
                    psi.FileName = "node";
                    psi.Arguments = "\"" + scriptPath + "\"";
                    psi.WorkingDirectory = baseDir;
                    psi.UseShellExecute = false;
                    psi.CreateNoWindow = true;

                    servidorProcess = Process.Start(psi);
                }

                lblStatusServidor.Text = "Status: Servidor online em http://127.0.0.1:3000";
                lblStatusServidor.ForeColor = Color.FromArgb(22, 163, 74);
                btnIniciar.Enabled = false;
                btnParar.Enabled = true;

                Process.Start("http://127.0.0.1:3000");
            }
            catch (Exception ex)
            {
                MessageBox.Show("Nao foi possivel iniciar o servidor Node.js: " + ex.Message, "LojistaPRO C#", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void PararServidor()
        {
            try
            {
                if (servidorProcess != null && !servidorProcess.HasExited)
                {
                    servidorProcess.Kill();
                    servidorProcess.Dispose();
                    servidorProcess = null;
                }
            }
            catch
            {
            }
            lblStatusServidor.Text = "Status: Servidor parado";
            lblStatusServidor.ForeColor = Color.FromArgb(100, 116, 139);
            btnIniciar.Enabled = true;
            btnParar.Enabled = false;
        }

        private void TestarImpressao()
        {
            if (cboImpressoras.SelectedItem == null)
            {
                MessageBox.Show("Nenhuma impressora encontrada no Windows.", "Impressao C#", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            string impressora = cboImpressoras.SelectedItem.ToString();
            string cupomTeste =
                "================================\n" +
                "        LOJISTAPRO C# (.NET)    \n" +
                "================================\n" +
                "Teste de Impressao Direta Windows\n" +
                "Data: " + DateTime.Now.ToString("dd/MM/yyyy HH:mm:ss") + "\n" +
                "Impressora: " + impressora + "\n" +
                "--------------------------------\n" +
                "Integracao C# funcionando 100%!\n" +
                "================================\n";

            try
            {
                Program.ImprimirTexto(cupomTeste, impressora);
                MessageBox.Show("Teste enviado para a impressora: " + impressora, "Sucesso", MessageBoxButtons.OK, MessageBoxIcon.Information);
            }
            catch (Exception ex)
            {
                MessageBox.Show("Falha ao imprimir: " + ex.Message, "Erro de Impressao", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void ExportarCSV()
        {
            string dbPath = Path.Combine(baseDir, "data", "database.json");
            if (!File.Exists(dbPath))
            {
                MessageBox.Show("Nenhum dado salvo em data\\database.json ainda. Abra o PDV primeiro para gerar a base.", "Exportar CSV", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            string csvPath = Path.Combine(baseDir, "data", "relatorio_vendas_" + DateTime.Now.ToString("yyyyMMdd_HHmmss") + ".csv");
            try
            {
                int qtd = Program.GerarRelatorioCSV(dbPath, csvPath);
                MessageBox.Show("Relatorio gerado com sucesso via C#!\nVendas exportadas: " + qtd + "\nArquivo: " + csvPath, "Exportacao Concluida", MessageBoxButtons.OK, MessageBoxIcon.Information);
                Process.Start("explorer.exe", "/select,\"" + csvPath + "\"");
            }
            catch (Exception ex)
            {
                MessageBox.Show("Erro ao exportar CSV: " + ex.Message, "Erro", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
    }
}
