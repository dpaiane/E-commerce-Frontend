/************ variaveis de ambiente ***************/
let produtoSelecionado = null;

// Recupera o carrinho do localStorage ou inicia vazio
function obterCarrinho() {
    return JSON.parse(localStorage.getItem("carrinhoTucanStore")) || [];
}

// Salva o carrinho atualizado no localStorage
function salvarCarrinho(carrinho) {
    localStorage.setItem("carrinhoTucanStore", JSON.stringify(carrinho));
}

/************* funcao que carrega os produtos e monta os card (index.html) ***************/
async function carregarProdutos(termo = '', categoria = '') {
    const container = document.getElementById("lista-produtos");
    if (!container) return; // Evita erro fora da index.html

    let url = 'https://dummyjson.com/products?limit=40';

    if (termo) {
        url = `https://dummyjson.com/products/search?q=${encodeURIComponent(termo)}`;
    } else if (categoria) {
        url = `https://dummyjson.com/products/category/${encodeURIComponent(categoria)}`;
    }

    const resposta = await fetch(url);
    const dados = await resposta.json();

    container.innerHTML = '';

    if (dados.products.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center py-5">
                <p class="text-muted fs-5">Nenhum produto encontrado para "<strong>${termo}</strong>".</p>
            </div>`;
        return;
    }

    dados.products.forEach(produto => {
        const precoFormatado = produto.price.toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        });

        // Escapa aspas na descrição para não quebrar o atributo HTML
        const descricaoSegura = produto.description.replace(/"/g, '&quot;');

        const cardHTML = `
            <div class="col-md-3 mb-4">
                <div class="product-card mx-auto">
                    <img src="${produto.thumbnail}" alt="${produto.title}" class="product-image" />
                    <div class="product-info">
                        <h3 class="product-title">${produto.title}</h3>
                        <p class="product-description">${produto.description}</p>
                        <div class="product-price">${precoFormatado}</div>
                        <button class="btn-buy" 
                            data-id="${produto.id}"
                            data-name="${produto.title}" 
                            data-description="${descricaoSegura}"
                            data-price="${produto.price}" 
                            data-image="${produto.thumbnail}">
                            Compre Agora
                        </button>
                    </div>
                </div>
            </div>`;
        container.innerHTML += cardHTML;
    });
}

// Eventos de busca (apenas se existirem na página atual)
const formBusca = document.getElementById("form-busca");
if (formBusca) {
    formBusca.addEventListener("submit", (e) => {
        e.preventDefault();
        document.querySelectorAll(".btn-category").forEach(b => b.classList.remove("active"));
        const termo = document.getElementById("input-busca").value.trim();
        carregarProdutos(termo);
    });
}

const inputBusca = document.getElementById("input-busca");
if (inputBusca) {
    inputBusca.addEventListener("search", (e) => {
        if (e.target.value === '') {
            document.querySelector('.btn-category[data-category=""]')?.classList.add("active");
            carregarProdutos();
        }
    });
}
// traduz as categorias
const traducoesCategorias = {
    "beauty": "Beleza",
    "fragrances": "Fragrâncias",
    "furniture": "Móveis",
    "groceries": "Supermercado",
    "home-decoration": "Decoração",
    "kitchen-accessories": "Cozinha",
    "laptops": "Notebooks",
    "mens-shirts": "Camisas Masculinas",
    "mens-shoes": "Calçados Masculinos",
    "mens-watches": "Relógios Masculinos",
    "mobile-accessories": "Acessórios Celular",
    "smartphones": "Smartphones",
    "sports-accessories": "Esportes",
    "sunglasses": "Óculos de Sol"
};

async function carregarCategorias() {
    const containerCategorias = document.getElementById("lista-categorias");
    if (!containerCategorias) return;

    const resposta = await fetch('https://dummyjson.com/products/category-list');
    const categorias = await resposta.json();
    const principais = categorias.slice(0, 8);

    containerCategorias.innerHTML = `
        <button type="button" class="btn-category active" data-category="">
            Todos
        </button>
    `;

    principais.forEach(item => {
        const nomeExibicao = traducoesCategorias[item] || item.replace('-', ' ');
        containerCategorias.innerHTML += `
            <button type="button" class="btn-category" data-category="${item}">
                ${nomeExibicao}
            </button>
        `;
    });

    const botoes = containerCategorias.querySelectorAll(".btn-category");
    botoes.forEach(botao => {
        botao.addEventListener("click", () => {
            botoes.forEach(b => b.classList.remove("active"));
            botao.classList.add("active");
            document.getElementById("input-busca").value = '';
            const categoriaSelecionada = botao.getAttribute("data-category");
            carregarProdutos('', categoriaSelecionada);
        });
    });
}

/************** Pega o click do botao comprar ***************/
document.addEventListener("click", function(event) {
    const botao = event.target.closest(".btn-buy");
    if (!botao) return;

    const id = botao.dataset.id;
    const nome = botao.dataset.name;
    const descricao = botao.dataset.description;
    const preco = Number(botao.dataset.price);
    const imagem = botao.dataset.image;

    produtoSelecionado = {
        id: id,
        nome: nome,
        descricao: descricao,
        preco: preco,
        imagem: imagem
    };

    // Esconde QR code caso tenha sido aberto anteriormente
    document.getElementById("area-qrcode")?.classList.add("d-none");

    document.getElementById("nome-produto-modal").textContent = nome;
    document.getElementById("preco-produto-modal").textContent =
        preco.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    document.getElementById("imagem-produto-modal").src = imagem;

    const modal = new bootstrap.Modal(document.getElementById("modalCompra"));
    modal.show();
});

/************* Botão Adicionar ao Carrinho (Modal) *************/
const btnAdicionarCarrinho = document.getElementById("btn-adicionar-carrinho");
if (btnAdicionarCarrinho) {
    btnAdicionarCarrinho.addEventListener("click", function() {
        if (!produtoSelecionado) return;

        const carrinho = obterCarrinho();
        // Verifica se o produto já existe no carrinho
        const itemExistente = carrinho.find(item => item.id === produtoSelecionado.id);

        if (itemExistente) {
            itemExistente.quantidade += 1;
        } else {
            carrinho.push({
                ...produtoSelecionado,
                quantidade: 1
            });
        }

        salvarCarrinho(carrinho);

        // Fecha o modal e redireciona ou avisa o usuário
        const modalElement = document.getElementById("modalCompra");
        const modalInstance = bootstrap.Modal.getInstance(modalElement);
        modalInstance.hide();

        alert(`"${produtoSelecionado.nome}" foi adicionado ao carrinho!`);
    });
}

/************* Botão finalizar compra (QR Code Modal) *************/
const btnFinalizarCompra = document.getElementById("btn-finalizar-compra");
if (btnFinalizarCompra) {
    btnFinalizarCompra.addEventListener("click", function() {
        const nome = produtoSelecionado.nome;
        const preco = produtoSelecionado.preco;
        const dadosQR = `Produto: ${nome} | Preço: R$ ${preco.toFixed(2)}`;
        const conteudoQR = encodeURIComponent(dadosQR);
        const urlQR = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${conteudoQR}`;

        document.getElementById("qrcode-produto").src = urlQR;
        document.getElementById("area-qrcode").classList.remove("d-none");
    });
}

/************** LÓGICA DA PÁGINA CARRINHO (carrinho.html) ******************/

function renderizarCarrinho() {
    const containerItens = document.getElementById("itens-carrinho");
    const resumoCarrinho = document.getElementById("resumo-carrinho");
    const totalElement = document.getElementById("total-carrinho");

    // Se não estiver na página carrinho.html, encerra
    if (!containerItens) return;

    const carrinho = obterCarrinho();
    containerItens.innerHTML = "";

    // Caso o carrinho esteja vazio
    if (carrinho.length === 0) {
        resumoCarrinho.classList.add("d-none");
        containerItens.innerHTML = `
            <div class="text-center py-5 bg-light rounded-3 shadow-sm">
                <h4 class="text-muted mb-3">Seu carrinho está vazio 🛒</h4>
                <p class="text-muted mb-4">Explore nossa loja e adicione produtos incríveis!</p>
                <a href="index.html" class="btn btn-success px-4 py-2">Ver Produtos</a>
            </div>
        `;
        return;
    }

    resumoCarrinho.classList.remove("d-none");
    let totalGeral = 0;

    carrinho.forEach((item, index) => {
        const subtotal = item.preco * item.quantidade;
        totalGeral += subtotal;

        const precoUnitarioFormatado = item.preco.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });

        const subtotalFormatado = subtotal.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });

        const itemHTML = `
            <div class="card shadow-sm border-0 p-3">
                <div class="row g-3 align-items-center">
                    <!-- Imagem à esquerda -->
                    <div class="col-12 col-sm-3 col-md-2 text-center">
                        <img src="${item.imagem}" alt="${item.nome}" class="img-fluid rounded" style="max-height: 120px; object-fit: contain;">
                    </div>

                    <!-- Descrição e Preço -->
                    <div class="col-12 col-sm-5 col-md-6">
                        <h5 class="fw-bold mb-1">${item.nome}</h5>
                        <p class="text-muted small mb-2">${item.descricao || ''}</p>
                        <div class="text-success fw-bold fs-5">
                            ${precoUnitarioFormatado} <small class="text-muted fw-normal fs-6">(un.)</small>
                        </div>
                        <div class="text-dark small fw-semibold mt-1">
                            Subtotal: ${subtotalFormatado}
                        </div>
                    </div>

                    <!-- Botões de Adicionar (aumentar qtd) e Remover -->
                    <div class="col-12 col-sm-4 col-md-4 d-flex flex-column align-items-sm-end justify-content-center gap-2">
                        <div class="d-flex align-items-center gap-2">
                            <button class="btn btn-outline-secondary btn-sm fw-bold px-3" onclick="alterarQuantidade(${index}, -1)">-</button>
                            <span class="fw-bold fs-5 px-2">${item.quantidade}</span>
                            <button class="btn btn-success btn-sm fw-bold px-3" onclick="alterarQuantidade(${index}, 1)" title="Adicionar mais uma unidade">+</button>
                        </div>
                        <button class="btn btn-outline-danger btn-sm mt-1" onclick="removerItem(${index})">
                            Remover produto
                        </button>
                    </div>
                </div>
            </div>
        `;
        containerItens.innerHTML += itemHTML;
    });

    totalElement.textContent = totalGeral.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

// Aumenta ou diminui a quantidade de um item no carrinho
function alterarQuantidade(index, delta) {
    const carrinho = obterCarrinho();
    if (!carrinho[index]) return;

    carrinho[index].quantidade += delta;

    // Se a quantidade chegar a 0, remove o item
    if (carrinho[index].quantidade <= 0) {
        carrinho.splice(index, 1);
    }

    salvarCarrinho(carrinho);
    renderizarCarrinho();
}

// Remove o produto completamente do carrinho
function removerItem(index) {
    const carrinho = obterCarrinho();
    carrinho.splice(index, 1);
    salvarCarrinho(carrinho);
    renderizarCarrinho();
}

// Botão de finalizar pedido na página do carrinho
const btnFinalizarPedido = document.getElementById("btn-finalizar-pedido");
if (btnFinalizarPedido) {
    btnFinalizarPedido.addEventListener("click", () => {
        alert("Pedido finalizado com sucesso! Obrigado por comprar na TucanStore.");
        localStorage.removeItem("carrinhoTucanStore");
        renderizarCarrinho();
    });
}

/************** Execução do modal dos gráficos da api chart js ******************/
document.addEventListener("DOMContentLoaded", () => {
    const modalEl = document.getElementById("modalDetalhesCatalogo");
    const btnDetalhes = document.getElementById("btnDetalhesGrafico");
    const statusEl = document.getElementById("statusGraficosCatalogo");

    if (!modalEl || typeof Chart === "undefined") return;

    const instanciasGraficos = {
        rating: null,
        quantidade: null,
        precoMedio: null
    };

    const paletaCores = [
        "rgba(13, 110, 253, 0.75)",
        "rgba(25, 135, 84, 0.75)",
        "rgba(255, 193, 7, 0.85)",
        "rgba(220, 53, 69, 0.75)",
        "rgba(111, 66, 193, 0.75)",
        "rgba(13, 202, 240, 0.75)",
        "rgba(253, 126, 20, 0.75)",
        "rgba(32, 201, 151, 0.75)"
    ];

    function gerarCores(quantidade) {
        return Array.from({ length: quantidade }, (_, i) => paletaCores[i % paletaCores.length]);
    }

    let produtosEmMemoria = Array.isArray(window.produtosCatalogo)
        ? window.produtosCatalogo
        : [];

    async function obterProdutos() {
        if (Array.isArray(window.produtosCatalogo) && window.produtosCatalogo.length > 0) {
            produtosEmMemoria = window.produtosCatalogo;
            return produtosEmMemoria;
        }

        if (produtosEmMemoria.length > 0) {
            return produtosEmMemoria;
        }

        const resposta = await fetch("https://dummyjson.com/products?limit=100");
        if (!resposta.ok) {
            throw new Error(`Falha ao carregar produtos (${resposta.status})`);
        }

        const dados = await resposta.json();
        produtosEmMemoria = Array.isArray(dados.products) ? dados.products : [];
        window.produtosCatalogo = produtosEmMemoria;
        return produtosEmMemoria;
    }

    function destruirGrafico(chave) {
        if (instanciasGraficos[chave]) {
            instanciasGraficos[chave].destroy();
            instanciasGraficos[chave] = null;
        }
    }

    function mostrarStatus(mensagem, tipo = "info") {
        if (!statusEl) return;
        statusEl.textContent = mensagem;
        statusEl.className = `alert alert-${tipo}`;
    }

    function esconderStatus() {
        if (!statusEl) return;
        statusEl.textContent = "";
        statusEl.className = "alert alert-info d-none";
    }

    function calcularMetricas(produtos) {
        // 1. Top 5 produtos por rating
        const topRating = [...produtos]
            .filter((item) => typeof item.rating === "number")
            .sort((a, b) => b.rating - a.rating)
            .slice(0, 5);

        // 2 e 3. Agrupamento por categoria já traduzida
        const mapaCategorias = new Map();

        for (const produto of produtos) {
            const categoriaTraduzida = traduzirCategoria(produto.category);
            const preco = Number(produto.price) || 0;

            if (!mapaCategorias.has(categoriaTraduzida)) {
                mapaCategorias.set(categoriaTraduzida, {
                    quantidade: 0,
                    somaPreco: 0
                });
            }

            const grupo = mapaCategorias.get(categoriaTraduzida);
            grupo.quantidade += 1;
            grupo.somaPreco += preco;
        }

        const categorias = Array.from(mapaCategorias.keys());
        const quantidadesPorCategoria = categorias.map((cat) => mapaCategorias.get(cat).quantidade);
        const precosMediosPorCategoria = categorias.map((cat) => {
            const { quantidade, somaPreco } = mapaCategorias.get(cat);
            return quantidade > 0 ? Number((somaPreco / quantidade).toFixed(2)) : 0;
        });

        return {
            topRating,
            categorias,
            quantidadesPorCategoria,
            precosMediosPorCategoria
        };
    }

    function renderizarGraficos(produtos) {
        const {
            topRating,
            categorias,
            quantidadesPorCategoria,
            precosMediosPorCategoria
        } = calcularMetricas(produtos);

        // Gráfico 1: Produtos com maior rating (Top 5)
        destruirGrafico("rating");
        const ctxRating = document.getElementById("graficoMaiorRating");
        if (ctxRating) {
            instanciasGraficos.rating = new Chart(ctxRating, {
                type: "bar",
                data: {
                    labels: topRating.map((p) => p.title),
                    datasets: [
                        {
                            label: "Rating (0 a 5)",
                            data: topRating.map((p) => p.rating),
                            backgroundColor: gerarCores(topRating.length),
                            borderWidth: 1
                        }
                    ]
                },
                options: {
                    indexAxis: "y",
                    responsive: true,
                    scales: {
                        x: {
                            min: 0,
                            max: 5
                        }
                    }
                }
            });
        }

        // Gráfico 2: Quantidade de produtos por categoria
        destruirGrafico("quantidade");
        const ctxQtd = document.getElementById("graficoQtdCategoria");
        if (ctxQtd) {
            instanciasGraficos.quantidade = new Chart(ctxQtd, {
                type: "doughnut",
                data: {
                    labels: categorias,
                    datasets: [
                        {
                            label: "Quantidade de produtos",
                            data: quantidadesPorCategoria,
                            backgroundColor: gerarCores(categorias.length),
                            borderWidth: 1
                        }
                    ]
                },
                options: {
                    responsive: true
                }
            });
        }

        // Gráfico 3: Preço médio por categoria
        destruirGrafico("precoMedio");
        const ctxPreco = document.getElementById("graficoPrecoMedioCategoria");
        if (ctxPreco) {
            instanciasGraficos.precoMedio = new Chart(ctxPreco, {
                type: "bar",
                data: {
                    labels: categorias,
                    datasets: [
                        {
                            label: "Preço médio",
                            data: precosMediosPorCategoria,
                            backgroundColor: gerarCores(categorias.length),
                            borderWidth: 1
                        }
                    ]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });
        }
    }

    // Evento principal ao abrir o modal do Bootstrap
    modalEl.addEventListener("shown.bs.modal", async () => {
        try {
            mostrarStatus("Carregando dados para os gráficos...", "info");
            const produtos = await obterProdutos();

            if (!produtos.length) {
                mostrarStatus("Nenhum produto encontrado para gerar os gráficos.", "warning");
                return;
            }

            esconderStatus();
            renderizarGraficos(produtos);
        } catch (erro) {
            mostrarStatus(`Não foi possível carregar os gráficos: ${erro.message}`, "danger");
        }
    });

    // Limpa os gráficos quando o modal é fechado
    modalEl.addEventListener("hidden.bs.modal", () => {
        destruirGrafico("rating");
        destruirGrafico("quantidade");
        destruirGrafico("precoMedio");
    });

    // Listener no botão "Detalhes" para feedback imediato caso necessário
    if (btnDetalhes) {
        btnDetalhes.addEventListener("click", () => {
            mostrarStatus("Preparando visualização do catálogo...", "info");
        });
    }
});  

/************* Tradução das categorias **************/
const traducaoCategorias = {
    "beauty": "Beleza",
    "fragrances": "Perfumes",
    "furniture": "Móveis",
    "groceries": "Mercearia",
    "home-decoration": "Decoração",
    "kitchen-accessories": "Utensílios de cozinha",
    "laptops": "Notebooks",
    "mens-shirts": "Camisas masculinas",
    "mens-shoes": "Calçados masculinos",
    "mens-watches": "Relógios masculinos",
    "mobile-accessories": "Acessórios para celular",
    "motorcycle": "Motocicletas",
    "skin-skincare": "Cuidados com a pele",
    "smartphones": "Smartphones",
    "sports-accessories": "Acessórios esportivos",
    "sunglasses": "Óculos de sol",
    "tablets": "Tablets",
    "tops": "Blusas e tops",
    "vehicle": "Veículos",
    "womens-dresses": "Vestidos femininos",
    "womens-shoes": "Calçados femininos",
    "womens-bags": "Bolsas femininas",
    "womens-jewellery": "Joias femininas",
    "womens-watches": "Relógios femininos"
};

function traduzirCategoria(categoria) {
    if (!categoria) return "Sem categoria";
    const chave = String(categoria).trim().toLowerCase();
    if (traducaoCategorias[chave]) {
        return traducaoCategorias[chave];
    }
    // Fallback legível caso a API retorne alguma categoria nova fora do mapa
    return chave
        .replace(/-/g, " ")
        .replace(/\b\w/g, (letra) => letra.toUpperCase());
}

/************************** Calculo do frete ***************************/
document.addEventListener('DOMContentLoaded', () => {
    const btnCalculoFrete = document.getElementById('btnCalculoFrete');
    const modalElement = document.getElementById('modalCalculoFrete');
    const formCep = document.getElementById('formCep');
    const inputCep = document.getElementById('inputCep');
    const btnBuscarCep = document.getElementById('btnBuscarCep');
    const feedbackCep = document.getElementById('feedbackCep');
    const resultadoEndereco = document.getElementById('resultadoEndereco');
    const textoEndereco = document.getElementById('textoEndereco');
    const opcoesFrete = document.getElementById('opcoesFrete');

    // 1. Garante o foco no input assim que o modal terminar de abrir
    modalElement.addEventListener('shown.bs.modal', () => {
        inputCep.focus();
    });

    // Opcional: Limpar dados ao fechar o modal
    modalElement.addEventListener('hidden.bs.modal', () => {
        formCep.reset();
        feedbackCep.classList.add('d-none');
        resultadoEndereco.classList.add('d-none');
    });

    // 2. Máscara automática para o CEP (00000-000)
    inputCep.addEventListener('input', (e) => {
        let valor = e.target.value.replace(/\D/g, ''); // Remove tudo que não é número
        if (valor.length > 5) {
            valor = valor.replace(/^(\d{5})(\d)/, '$1-$2');
        }
        e.target.value = valor;
    });

    // 3. Intercepta o envio do formulário e busca na ViaCEP
    formCep.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Reseta estados anteriores
        feedbackCep.classList.add('d-none');
        resultadoEndereco.classList.add('d-none');

        const cepLimpo = inputCep.value.replace(/\D/g, '');

        // Validação básica de tamanho
        if (cepLimpo.length !== 8) {
            mostrarErro('Por favor, digite um CEP válido com 8 dígitos.');
            return;
        }

        // Estado de carregamento no botão
        btnBuscarCep.disabled = true;
        btnBuscarCep.textContent = 'Buscando...';

        try {
            const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
            
            if (!response.ok) {
                throw new Error('Erro na comunicação com o servidor.');
            }

            const dados = await response.json();

            // A API ViaCEP retorna { erro: true } quando o CEP tem 8 dígitos mas não existe
            if (dados.erro) {
                mostrarErro('CEP não encontrado. Verifique o número digitado.');
                return;
            }

            // Monta e exibe o endereço
            const logradouro = dados.logradouro ? `${dados.logradouro}, ` : '';
            const bairro = dados.bairro ? `${dados.bairro} - ` : '';
            
            textoEndereco.innerHTML = `
                <strong>${logradouro}${bairro}${dados.localidade}/${dados.uf}</strong><br>
                CEP: ${dados.cep}
            `;

            // Chama sua função de cálculo de frete passando o estado (UF) ou CEP
            calcularValorFrete(dados);

            resultadoEndereco.classList.remove('d-none');

        } catch (error) {
            mostrarErro('Não foi possível consultar o CEP no momento. Tente novamente.');
            console.error(error);
        } finally {
            btnBuscarCep.disabled = false;
            btnBuscarCep.textContent = 'Buscar';
        }
    });

    function mostrarErro(mensagem) {
        feedbackCep.textContent = mensagem;
        feedbackCep.classList.remove('d-none');
    }

    // 4. Gancho para o próximo passo (o que acontece depois de mostrar o endereço)
    function calcularValorFrete(dadosEndereco) {
        // Exemplo simples baseado na UF retornada pela ViaCEP
        if (dadosEndereco.uf === 'RS') {
            opcoesFrete.innerHTML = 'Frete Fixo Regional: R$ 15,00 (Entrega em até 2 dias úteis)';
        } else {
            opcoesFrete.innerHTML = 'Frete Nacional: R$ 28,90 (Entrega em até 6 dias úteis)';
        }
    }
});

/************* Mapa da Leaflet com pinos e localização da empresa **********/
/************* Mapa da Leaflet com pinos e localização da empresa **********/
document.addEventListener('DOMContentLoaded', () => {
    const statusTexto = document.getElementById('statusLocalizacao');

    // Coordenadas fixas da empresa (Avenida Brasil)
    const latEmpresa = -30.001472;
    const lngEmpresa = -51.191598;

    // 1. Inicializa o mapa já centralizado na empresa
    const mapa = L.map('mapa').setView([latEmpresa, lngEmpresa], 15);

    // 2. Adiciona a camada visual gratuita do OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(mapa);

    // 3. DECLARAÇÃO DO ÍCONE VERMELHO (era isso que estava faltando!)
    const iconeDestino = new L.Icon({
        iconUrl: '/assets/favicon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [30, 45],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });

    // 4. Adiciona o pino da empresa imediatamente (garante que apareça mesmo se o GPS falhar)
    const pinoEmpresa = L.marker([latEmpresa, lngEmpresa], { icon: iconeDestino })
        .addTo(mapa).bindPopup('<strong>Nossa sede!</strong>').openPopup();

    // 5. Solicita a localização do usuário
    if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
            (posicao) => {
                const latUsuario = posicao.coords.latitude;
                const lngUsuario = posicao.coords.longitude;

                // Adiciona o pino do usuário (azul padrão)
                L.marker([latUsuario, lngUsuario]).addTo(mapa).bindPopup('<strong>Você está aqui!</strong>').openPopup();

                statusTexto.textContent = 'Localização encontrada com sucesso.';
            },
            (erro) => {
                console.warn('Erro ao obter localização:', erro.message);
                statusTexto.textContent = 'Não foi possível obter sua localização, mas nossa sede está marcada no mapa.';
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    } else {
        statusTexto.textContent = 'Seu navegador não suporta geolocalização.';
    }
});
// Inicializa funções conforme a página aberta
carregarCategorias();
carregarProdutos();
renderizarCarrinho();