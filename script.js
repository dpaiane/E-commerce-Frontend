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

/**************************************************************
 * LÓGICA DA PÁGINA CARRINHO (carrinho.html)
 **************************************************************/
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

// Inicializa funções conforme a página aberta
carregarCategorias();
carregarProdutos();
renderizarCarrinho();