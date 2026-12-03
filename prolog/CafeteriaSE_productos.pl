:- use_module(library(pce)).
:- use_module(library(pce_style_item)).

:- prolog_load_context(directory, Dir),
   directory_file_path(Dir, 'bdc.pl', Bdc),
   asserta(archivo_bdc(Bdc)).

producto('Cafe americano').
producto('Cafe capuchino').
producto('Latte').
producto('Chocolate caliente').
producto('Te helado').
producto('Frappe').
producto('Sandwich').
producto('Croissant').
producto('Pastel de chocolate').
producto('Galletas').

es_calificacion('Excelente').
es_calificacion('Bueno').
es_calificacion('Regular').
es_calificacion('Malo').
es_calificacion('Muy malo').

inicio :-
    new(D, dialog('Sistema experto - Cafeteria')),
    send(D, size, size(440, 220)),
    send(D, background, colour(grey)),
    send(D, append, new(T, label(titulo, 'Opiniones de productos'))),
    send(T, font, font(helvetica, bold, 16)),
    send(D, append, button('Agregar opinion', message(@prolog, nueva_opinion))),
    send(D, append, button('Salir', message(D, destroy))),
    send(D, open, point(350, 220)).

nueva_opinion :-
    new(D, dialog('Nueva opinion')),
    send(D, size, size(500, 330)),
    send(D, append, new(T, label(titulo, 'Dejanos tu opinion sobre un producto'))),
    send(T, font, font(helvetica, bold, 13)),
    new(MenuProducto, menu('Producto', choice)),
    findall(P, producto(P), Productos),
    send_list(MenuProducto, append, Productos),
    send(D, append, MenuProducto),
    new(CampoNombre, text_item('Nombre del cliente')),
    send(CampoNombre, length, 45),
    send(D, append, CampoNombre),
    new(MenuCalificacion, menu('Calificacion', choice)),
    send_list(MenuCalificacion, append, ['Excelente', 'Bueno', 'Regular', 'Malo']),
    send(D, append, MenuCalificacion),
    new(CampoComentario, text_item('Comentario')),
    send(CampoComentario, length, 45),
    send(D, append, CampoComentario),
    send(D, append,
         button('Guardar opinion',
                message(@prolog, guardar_opinion,
                        MenuProducto?selection,
                        CampoNombre?selection,
                        MenuCalificacion?selection,
                        CampoComentario?selection,
                        D))),
    send(D, append, button('Cancelar', message(D, destroy))),
    send(D, open, point(400, 250)).

guardar_opinion(Producto, Nombre, Calificacion, Comentario, D) :-
    ( producto(Producto), Nombre \== '', es_calificacion(Calificacion), Comentario \== ''
    -> ( guardar_en_bdc(Producto, Nombre, Calificacion, Comentario)
       -> send(D, destroy), mostrar_mensaje('Opinion guardada correctamente')
       ; mostrar_mensaje('No se pudo guardar la opinion. Revisa bdc.pl.')
       )
    ; mostrar_mensaje('Completa todos los campos.')
    ).

guardar_en_bdc(Producto, Nombre, Calificacion, Comentario) :-
    archivo_bdc(Archivo),
    setup_call_cleanup(
        open(Archivo, append, Flujo, [encoding(utf8)]),
        write_term(Flujo, opinion(Producto, Nombre, Calificacion, Comentario, ''),
                   [quoted(true), fullstop(true), nl(true)]),
        close(Flujo)
    ).

mostrar_mensaje(Mensaje) :-
    new(D, dialog('Resultado')),
    send(D, size, size(420, 130)),
    send(D, append, label(resultado, Mensaje)),
    send(D, append, button('Aceptar', message(D, destroy))),
    send(D, open, point(450, 300)).
