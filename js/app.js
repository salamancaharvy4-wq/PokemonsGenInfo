(function () {
    "use strict";

    var GENERATIONS = [
        "Gen I",
        "Gen II",
        "Gen III",
        "Gen IV",
        "Gen V",
        "Gen VI",
        "Gen VII",
        "Gen VIII",
        "Gen IX"
    ];

    var IMAGE_KEY = "pokemon-static-image-";
    var DELETE_KEY = "pokemon-static-deleted-";
    var app = document.getElementById("app");
    var alerts = document.getElementById("alerts");
    var year = document.getElementById("year");
    var allPokemon = Object.values(window.POKEMON_DATA || {}).sort(function (a, b) {
        return a.id - b.id;
    });
    var byId = allPokemon.reduce(function (map, pokemon) {
        map[String(pokemon.id)] = pokemon;
        return map;
    }, {});

    if (year) {
        year.textContent = String(new Date().getFullYear());
    }

    function escapeHtml(value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                "\"": "&quot;",
                "'": "&#39;"
            }[char];
        });
    }

    function escapeXml(value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                "\"": "&quot;",
                "'": "&apos;"
            }[char];
        });
    }

    function typeClass(type) {
        return String(type || "").trim().replace(/[^A-Za-z]/g, "");
    }

    function numberOnly(pokemon) {
        return String(pokemon.pokedex_number || "").replace(/^#/, "");
    }

    function placeholderDataUri(name) {
        var label = escapeXml(name || "?");
        var svg = [
            "<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300' viewBox='0 0 300 300'>",
            "<rect width='300' height='300' rx='24' fill='#f1f3f5'/>",
            "<circle cx='150' cy='130' r='58' fill='#d9dee3'/>",
            "<rect x='74' y='205' width='152' height='16' rx='8' fill='#c5ccd3'/>",
            "<text x='150' y='260' text-anchor='middle' font-family='Segoe UI, Arial' font-size='20' font-weight='700' fill='#59616a'>",
            label,
            "</text></svg>"
        ].join("");
        return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
    }

    function imageSrc(pokemon) {
        var override = localStorage.getItem(IMAGE_KEY + pokemon.id);
        if (override) {
            return override;
        }

        if (localStorage.getItem(DELETE_KEY + pokemon.id) === "1") {
            return placeholderDataUri(pokemon.name);
        }

        return "images/pokedex/" + encodeURIComponent(pokemon.image);
    }

    function imageTag(pokemon, className) {
        return [
            "<img src=\"",
            escapeHtml(imageSrc(pokemon)),
            "\" class=\"",
            escapeHtml(className),
            "\" alt=\"",
            escapeHtml(pokemon.name),
            "\" data-poke-name=\"",
            escapeHtml(pokemon.name),
            "\">"
        ].join("");
    }

    function typeBadges(type, small) {
        return String(type || "").split("/").map(function (item) {
            var clean = item.trim();
            return [
                "<span class=\"badge ",
                small ? "badge-sm " : "",
                "type-",
                escapeHtml(typeClass(clean)),
                "\">",
                escapeHtml(clean),
                "</span>"
            ].join("");
        }).join("");
    }

    function roleBadge(role) {
        var safeRole = role === "starter" ? "starter" : "normal";
        return [
            "<span class=\"role-badge role-",
            safeRole,
            "\">",
            escapeHtml(role),
            "</span>"
        ].join("");
    }

    function pokemonLink(id) {
        return "index.html?id=" + encodeURIComponent(id);
    }

    function generationLink(generation) {
        return "index.html?gen=" + encodeURIComponent(generation);
    }

    function selectedGeneration() {
        var params = new URLSearchParams(window.location.search);
        var gen = params.get("gen") || "Gen I";
        return GENERATIONS.indexOf(gen) >= 0 ? gen : "Gen I";
    }

    function renderGenerationNav(current) {
        return [
            "<div class=\"gen-nav\">",
            GENERATIONS.map(function (gen) {
                return [
                    "<a href=\"",
                    generationLink(gen),
                    "\" class=\"gen-link ",
                    gen === current ? "active" : "",
                    "\" data-route>",
                    escapeHtml(gen),
                    "</a>"
                ].join("");
            }).join(""),
            "</div>"
        ].join("");
    }

    function pokemonCard(pokemon, compact) {
        return [
            "<a href=\"",
            pokemonLink(pokemon.id),
            "\" class=\"card-link\" data-route>",
            "<article class=\"card pokemon-card\">",
            compact ? "<span class=\"card-number\">#" + escapeHtml(numberOnly(pokemon)) + "</span>" : "",
            imageTag(pokemon, "card-img"),
            "<div class=\"card-body\">",
            compact ? "" : "<span class=\"pokemon-number\">#" + escapeHtml(numberOnly(pokemon)) + "</span>",
            "<h3 class=\"card-title\">",
            escapeHtml(pokemon.name),
            "</h3>",
            "<div class=\"badge-row\">",
            typeBadges(pokemon.type, compact),
            "</div>",
            "</div>",
            "</article>",
            "</a>"
        ].join("");
    }

    function renderIndex() {
        var gen = selectedGeneration();
        var showcase = allPokemon.filter(function (pokemon) {
            return pokemon.generation === gen && pokemon.is_showcase === true;
        });
        var starters = showcase.filter(function (pokemon) {
            return pokemon.role === "starter";
        });
        var normalList = showcase.filter(function (pokemon) {
            return pokemon.role !== "starter";
        });

        app.innerHTML = [
            renderGenerationNav(gen),
            "<section class=\"starter-box\">",
            "<h1 class=\"starter-title\">",
            escapeHtml(gen),
            " Starters</h1>",
            "<div class=\"starter-grid\">",
            starters.map(function (pokemon) {
                return pokemonCard(pokemon, false);
            }).join(""),
            "</div>",
            "</section>",
            "<section class=\"main-list\">",
            "<div class=\"section-heading\"><h2>Regional List</h2></div>",
            "<div class=\"regional-grid\">",
            normalList.map(function (pokemon) {
                return pokemonCard(pokemon, true);
            }).join(""),
            "</div>",
            "</section>"
        ].join("");

        hydrateImages();
    }

    function detailField(label, value) {
        return [
            "<div>",
            "<dt>",
            escapeHtml(label),
            "</dt>",
            "<dd>",
            value,
            "</dd>",
            "</div>"
        ].join("");
    }

    function evolutionCard(pokemon, options) {
        var finalClass = options.final ? " final" : "";
        var currentClass = options.current ? " current" : "";
        var inner = [
            "<article class=\"card evolution-card",
            currentClass,
            finalClass,
            "\">",
            imageTag(pokemon, "card-img evolution-img"),
            "<div class=\"evolution-body\">",
            options.current ? "<span class=\"evolution-kicker\">Current Form</span>" : "<span class=\"pokemon-number\">#" + escapeHtml(numberOnly(pokemon)) + "</span>",
            "<h3 class=\"evolution-name ",
            options.final ? "final-name" : "",
            "\">",
            escapeHtml(pokemon.name),
            "</h3>",
            options.current ? "" : "<div class=\"badge-row\">" + typeBadges(pokemon.type, true) + "</div>",
            options.current ? "" : "<a href=\"" + pokemonLink(pokemon.id) + "\" class=\"btn-pokedex btn-sm\" data-route>View Info</a>",
            "</div>",
            "</article>"
        ].join("");

        if (options.current) {
            return inner;
        }

        return [
            "<div>",
            inner,
            "</div>"
        ].join("");
    }

    function arrowHtml() {
        return [
            "<div class=\"evo-arrow desktop-arrow\">&gt;</div>",
            "<div class=\"evo-arrow mobile-arrow\">v</div>"
        ].join("");
    }

    function renderEvolution(pokemon) {
        var next = pokemon.next_evolution_id ? byId[String(pokemon.next_evolution_id)] : null;
        var final = pokemon.final_evolution_id ? byId[String(pokemon.final_evolution_id)] : null;

        if (!next && !final) {
            return "<div class=\"no-evolution\">No Evolution Available</div>";
        }

        return [
            "<div class=\"evolution-grid ",
            final ? "evo-count-3" : "evo-count-2",
            "\">",
            evolutionCard(pokemon, { current: true }),
            next ? arrowHtml() + evolutionCard(next, { current: false, final: false }) : "",
            final ? arrowHtml() + evolutionCard(final, { current: false, final: true }) : "",
            "</div>"
        ].join("");
    }

    function renderShow(id) {
        var pokemon = byId[String(id)];
        if (!pokemon) {
            app.innerHTML = [
                "<div class=\"empty-state\">",
                "<h1>Pokemon Not Found</h1>",
                "<a href=\"index.html\" class=\"btn-pokedex\" data-route>Back to Home</a>",
                "</div>"
            ].join("");
            return;
        }

        app.innerHTML = [
            "<div class=\"detail-wrap\">",
            "<a href=\"",
            generationLink(pokemon.generation),
            "\" class=\"btn-pokedex mb-4\" data-route>Back to ",
            escapeHtml(pokemon.generation),
            "</a>",
            "<article class=\"card detail-card\">",
            "<div class=\"detail-grid\">",
            "<div class=\"detail-image-panel\">",
            imageTag(pokemon, "detail-image"),
            "</div>",
            "<div>",
            "<div class=\"detail-heading\">",
            "<h1>",
            escapeHtml(pokemon.name),
            "</h1>",
            "<span class=\"detail-number\">#",
            escapeHtml(numberOnly(pokemon)),
            "</span>",
            "</div>",
            "<div class=\"badge-row\" style=\"justify-content:flex-start;\">",
            typeBadges(pokemon.type, false),
            "</div>",
            "<div class=\"details-grid\">",
            "<dl class=\"details-list\">",
            detailField("Generation", escapeHtml(pokemon.generation)),
            detailField("Ability", escapeHtml(pokemon.ability)),
            detailField("Habitat", escapeHtml(pokemon.habitat)),
            detailField("Role", roleBadge(pokemon.role)),
            "</dl>",
            "</div>",
            "</div>",
            "</div>",
            "</article>",
            "<section class=\"evolution-section\">",
            "<h2 class=\"evolution-title\">Evolution Line</h2>",
            renderEvolution(pokemon),
            "</section>",
            "</div>"
        ].join("");

        hydrateImages();
    }

    function renderManagement() {
        var rows = allPokemon.map(function (pokemon) {
            return [
                "<tr>",
                "<td class=\"table-number\">",
                escapeHtml(pokemon.pokedex_number),
                "</td>",
                "<td>",
                "<div class=\"table-name\">",
                "<span>",
                escapeHtml(pokemon.name),
                "</span>",
                "<span class=\"type-chip\">",
                escapeHtml(pokemon.type),
                "</span>",
                "</div>",
                "</td>",
                "<td><span class=\"gen-chip\">",
                escapeHtml(pokemon.generation),
                "</span></td>",
                "<td>",
                "<div class=\"image-cell\">",
                "<div class=\"thumb-box\">",
                imageTag(pokemon, "thumb-img"),
                "</div>",
                "<div class=\"image-name\">",
                escapeHtml(pokemon.image),
                "</div>",
                "</div>",
                "</td>",
                "<td class=\"actions-cell\">",
                "<div class=\"action-row\">",
                "<form class=\"upload-form\" data-upload-id=\"",
                escapeHtml(pokemon.id),
                "\">",
                "<input class=\"file-input\" type=\"file\" accept=\"image/*\" required>",
                "<button class=\"btn-success\" type=\"submit\" title=\"Upload image\">Upload</button>",
                "</form>",
                "<form data-delete-id=\"",
                escapeHtml(pokemon.id),
                "\">",
                "<button class=\"btn-danger\" type=\"submit\" title=\"Delete image\">Delete</button>",
                "</form>",
                "</div>",
                "</td>",
                "</tr>"
            ].join("");
        }).join("");

        app.innerHTML = [
            "<div class=\"management-heading\">",
            "<h1>Image Management</h1>",
            "<a href=\"index.html\" class=\"btn-pokedex\" data-route>Back to Home</a>",
            "</div>",
            "<div class=\"card table-card\">",
            "<div class=\"table-responsive\">",
            "<table>",
            "<thead>",
            "<tr>",
            "<th style=\"width:80px;\">#</th>",
            "<th style=\"width:200px;\">Pokemon</th>",
            "<th style=\"width:120px;\">Gen</th>",
            "<th style=\"width:180px;\">Current Image</th>",
            "<th class=\"actions-cell\">Actions</th>",
            "</tr>",
            "</thead>",
            "<tbody>",
            rows,
            "</tbody>",
            "</table>",
            "</div>",
            "</div>",
            "<div class=\"mobile-note\">Swipe table left/right to see more</div>"
        ].join("");

        hydrateImages();
    }

    function hydrateImages() {
        app.querySelectorAll("img[data-poke-name]").forEach(function (img) {
            img.addEventListener("error", function () {
                img.src = placeholderDataUri(img.getAttribute("data-poke-name"));
            }, { once: true });
        });
    }

    function render() {
        var params = new URLSearchParams(window.location.search);
        var view = params.get("view");
        var id = params.get("id");

        if (view === "management") {
            document.body.dataset.view = "management";
            renderManagement();
            return;
        }

        if (id) {
            document.body.dataset.view = "detail";
            renderShow(id);
            return;
        }

        document.body.dataset.view = "index";
        renderIndex();
    }

    function navigate(href) {
        window.history.pushState({}, "", href);
        render();
        window.scrollTo(0, 0);
    }

    function flash(type, message) {
        alerts.innerHTML = [
            "<div class=\"alert ",
            type === "success" ? "alert-success" : "alert-error",
            "\">",
            "<span>",
            escapeHtml(message),
            "</span>",
            "<button class=\"alert-close\" type=\"button\" data-alert-close aria-label=\"Close alert\">&times;</button>",
            "</div>"
        ].join("");
    }

    document.addEventListener("click", function (event) {
        var close = event.target.closest("[data-alert-close]");
        if (close) {
            alerts.innerHTML = "";
            return;
        }

        var link = event.target.closest("a[data-route]");
        if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return;
        }

        event.preventDefault();
        navigate(link.getAttribute("href"));
    });

    document.addEventListener("submit", function (event) {
        var uploadForm = event.target.closest("[data-upload-id]");
        var deleteForm = event.target.closest("[data-delete-id]");

        if (uploadForm) {
            event.preventDefault();
            var uploadId = uploadForm.getAttribute("data-upload-id");
            var pokemon = byId[String(uploadId)];
            var input = uploadForm.querySelector("input[type='file']");
            var file = input && input.files ? input.files[0] : null;

            if (!pokemon || !file) {
                flash("error", "Please select an image file.");
                return;
            }

            if (!/^image\//.test(file.type)) {
                flash("error", "Please select a valid image file.");
                return;
            }

            if (file.size > 2 * 1024 * 1024) {
                flash("error", "Image must be 2 MB or smaller.");
                return;
            }

            var reader = new FileReader();
            reader.addEventListener("load", function () {
                try {
                    localStorage.setItem(IMAGE_KEY + pokemon.id, String(reader.result));
                    localStorage.removeItem(DELETE_KEY + pokemon.id);
                    flash("success", "Image uploaded successfully for " + pokemon.name + ".");
                    renderManagement();
                } catch (error) {
                    flash("error", "Browser storage is full. Try a smaller image.");
                }
            });
            reader.readAsDataURL(file);
            return;
        }

        if (deleteForm) {
            event.preventDefault();
            var deleteId = deleteForm.getAttribute("data-delete-id");
            var target = byId[String(deleteId)];

            if (!target) {
                flash("error", "Pokemon not found.");
                return;
            }

            if (!window.confirm("Delete image for " + target.name + "?")) {
                return;
            }

            localStorage.removeItem(IMAGE_KEY + target.id);
            localStorage.setItem(DELETE_KEY + target.id, "1");
            flash("success", "Image deleted successfully for " + target.name + ".");
            renderManagement();
        }
    });

    window.addEventListener("popstate", render);
    render();
}());
