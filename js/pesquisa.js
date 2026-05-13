// =========================
// FONTE DE MARCADORES
// =========================

// Cria uma fonte de dados vetoriais vazia — aqui ficam armazenados os marcadores do mapa
const marcadoresSource = new ol.source.Vector();


// =========================
// CAMADA DE MARCADORES
// =========================

// Cria uma camada vetorial que renderiza os marcadores no mapa
const marcadoresLayer = new ol.layer.Vector({

    source: marcadoresSource, // Usa a fonte criada acima como origem dos dados

    style: new ol.style.Style({ // Define a aparência visual dos marcadores

        image: new ol.style.Circle({ // Marcador em formato de círculo

            radius: 10, // Raio do círculo em pixels

            fill: new ol.style.Fill({
                color: "#3b82f6" // Cor de preenchimento do círculo (azul)
            }),

            stroke: new ol.style.Stroke({
                color: "white", // Cor da borda do círculo (branca)
                width: 2        // Espessura da borda em pixels
            })

        })

    })

});


// =========================
// MAPA OPENLAYERS
// =========================

// Cria o mapa e o vincula à div id="mapa" no HTML
const mapa = new ol.Map({

    target: "mapa", // Id da div HTML onde o mapa será desenhado

    layers: [ // Lista de camadas que compõem o mapa (ordem importa: fundo → frente)

        new ol.layer.Tile({ // Camada de tiles: os quadradinhos de imagem que formam o mapa base

            source: new ol.source.OSM() // OpenStreetMap como fonte das imagens do mapa (gratuito)

        }),

        marcadoresLayer // Camada de marcadores renderizada por cima do mapa base

    ],

    view: new ol.View({ // Define a posição e zoom iniciais da câmera do mapa

        center: ol.proj.fromLonLat([-47.9292, -15.7801]), // Centraliza no Brasil (converte lon/lat para coordenadas internas do OpenLayers)

        zoom: 4 // Nível de zoom inicial (4 = visão continental)

    })

});


// =========================
// BUSCA POR NOME DE CIDADE
// =========================

// Captura o formulário do HTML pelo id
const formulario = document.getElementById("formPesquisa");

// Ouve o evento submit (clique no botão ou Enter no teclado)
formulario.addEventListener("submit", async function (evento) {

    evento.preventDefault(); // Impede o formulário de recarregar a página

    // Lê o texto digitado no campo input
    const cidade = document.getElementById("cidadeInput").value.trim();

    // Captura a div onde o resultado será exibido
    const resultado = document.getElementById("resultado");

    // Sai da função sem fazer nada se o campo estiver vazio
    if (cidade === "") {
        alert("Digite uma cidade!");
        return;
    }

    // Exibe mensagem de espera enquanto a API responde
    resultado.innerHTML = "<p>Carregando...</p>";

    // Monta a URL da Nominatim (geocoding gratuito do OpenStreetMap, sem chave)
    // encodeURIComponent garante que acentos e espaços fiquem no formato correto para URL
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(cidade)}&format=json&limit=1&addressdetails=1`;

    try {

        // Faz a requisição à API e aguarda a resposta
        const resposta = await fetch(url, {
            headers: { "Accept-Language": "pt-BR" } // Solicita resposta em português
        });

        // Converte a resposta para objeto JavaScript
        const dados = await resposta.json();

        // Se a API não encontrou nenhum resultado, exibe aviso e encerra
        if (dados.length === 0) {
            resultado.innerHTML = "<p>Cidade não encontrada.</p>";
            return;
        }

        // Pega o primeiro resultado do array retornado
        const local = dados[0];

        // Converte as coordenadas de string para número (a Nominatim retorna como texto)
        const latitude  = parseFloat(local.lat);
        const longitude = parseFloat(local.lon);

        // Extrai o país; usa "—" se não vier na resposta
        const pais = local.address?.country ?? "—";

        // Exibe as informações na div de resultado
        resultado.innerHTML = `
            <h2>${local.display_name}</h2>
            <p><strong>País:</strong> ${pais}</p>
            <p><strong>Latitude:</strong> ${latitude.toFixed(5)}°</p>
            <p><strong>Longitude:</strong> ${longitude.toFixed(5)}°</p>
        `;

        // Adiciona um marcador no local encontrado (reusa a função de marcar)
        adicionarMarcador(ol.proj.fromLonLat([longitude, latitude]));

        // Voa até a cidade no mapa com animação
        mapa.getView().animate({
            center: ol.proj.fromLonLat([longitude, latitude]), // Destino em coordenadas do OpenLayers
            zoom: 10,     // Zoom de cidade
            duration: 1500 // Duração da animação em ms
        });

    } catch (erro) {

        console.error(erro); // Registra o erro no console para depuração

        resultado.innerHTML = "<p>Erro ao conectar com a API.</p>";
    }

});


// =========================
// EVENTO DE CLIQUE NO MAPA
// =========================

// =========================
// FUNÇÃO REUTILIZÁVEL: ADICIONAR MARCADOR
// =========================

// Recebe uma coordenada no formato interno do OpenLayers e coloca um marcador no mapa
function adicionarMarcador(coordenada) {

    marcadoresSource.clear(); // Remove o marcador anterior (mantém sempre só um)

    const marcador = new ol.Feature({
        geometry: new ol.geom.Point(coordenada) // Cria um ponto na coordenada recebida
    });

    marcadoresSource.addFeature(marcador); // Adiciona ao mapa (aparece automaticamente)
}


// Registra uma função que será chamada toda vez que o usuário clicar no mapa
mapa.on("click", function (evento) {

    // evento.coordinate: coordenada interna do OpenLayers (EPSG:3857)
    // ol.proj.toLonLat: converte para longitude/latitude legível (EPSG:4326)
    const coordenadas = ol.proj.toLonLat(evento.coordinate);

    const longitude = coordenadas[0].toFixed(5); // Arredonda para 5 casas decimais
    const latitude  = coordenadas[1].toFixed(5);

    // Coloca o marcador no ponto clicado
    adicionarMarcador(evento.coordinate);


    // =========================
    // EXIBE AS COORDENADAS
    // =========================

    // Captura a div de resultado no HTML
    const resultado = document.getElementById("resultado");

    // Injeta o HTML com as coordenadas do ponto clicado
    resultado.innerHTML = `

        <h2>📍 Ponto Selecionado</h2>

        <p>
            <strong>Latitude:</strong>
            ${latitude}° <!-- Coordenada norte-sul; negativo = hemisfério sul -->
        </p>

        <p>
            <strong>Longitude:</strong>
            ${longitude}° <!-- Coordenada leste-oeste; negativo = hemisfério oeste -->
        </p>

        <p>
            <strong>Zoom atual:</strong>
            ${mapa.getView().getZoom().toFixed(1)} <!-- Nível de zoom atual da câmera do mapa -->
        </p>

    `;


    // =========================
    // ANIMA A CÂMERA
    // =========================

    // Move suavemente a câmera do mapa para centralizar no ponto clicado
    mapa.getView().animate({

        center: evento.coordinate, // Destino da animação: coordenada clicada

        duration: 500 // Duração da animação em milissegundos (0.5 segundos)

    });

});
