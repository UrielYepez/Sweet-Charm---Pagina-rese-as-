:- use_module(library(http/json)).
:- use_module(library(readutil)).

% La ruta se calcula respecto a este archivo; no depende de la carpeta del usuario.
:- prolog_load_context(directory, Dir),
   directory_file_path(Dir, 'bdc.pl', Bdc),
   asserta(ruta_bdc(Bdc)).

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

% Convierte la puntuacion del formulario (1 a 5) a las categorias del sistema experto.
calificacion_estrellas(5, 'Excelente').
calificacion_estrellas(4, 'Bueno').
calificacion_estrellas(3, 'Regular').
calificacion_estrellas(2, 'Malo').
calificacion_estrellas(1, 'Muy malo').

main :-
    current_prolog_flag(argv, Args),
    ( Args = ['productos'] -> listar_productos
    ; Args = ['guardar', ArchivoJson] -> guardar_resena(ArchivoJson, local)
    ; Args = ['guardar_web', ArchivoJson] -> guardar_resena(ArchivoJson, web)
    ; Args = ['opiniones'] -> listar_opiniones
    ; Args = ['eliminar', IndiceAtom] -> atom_number(IndiceAtom, Indice), eliminar_opinion(Indice)
    ; format(user_error, 'Uso: productos | guardar archivo.json~n', []), halt(2)
    ).

listar_productos :-
    findall(P, producto(P), Productos),
    json_write_dict(current_output, _{productos:Productos}),
    nl.

guardar_resena(ArchivoJson, Origen) :-
    setup_call_cleanup(
        open(ArchivoJson, read, Stream, [encoding(utf8)]),
        json_read_dict(Stream, Datos),
        close(Stream)
    ),
    atom_string(Producto, Datos.producto),
    atom_string(Nombre, Datos.nombre),
    atom_string(Comentario, Datos.comentario),
    atom_string(Imagen, Datos.imagen),
    Estrellas = Datos.estrellas,
    ( (Origen == web ; producto(Producto)) -> true
    ; throw(error(producto_no_valido(Producto), _))
    ),
    ( integer(Estrellas), calificacion_estrellas(Estrellas, Calificacion) -> true
    ; throw(error(calificacion_no_valida(Estrellas), _))
    ),
    string_length(Datos.nombre, LargoNombre),
    ( LargoNombre > 0 -> true ; throw(error(nombre_vacio, _)) ),
    string_length(Datos.comentario, LargoComentario),
    ( LargoComentario > 0 -> true ; throw(error(comentario_vacio, _)) ),
    Opinion = opinion(Producto, Nombre, Calificacion, Comentario, Imagen),
    ruta_bdc(Bdc),
    setup_call_cleanup(
        open(Bdc, append, Salida, [encoding(utf8)]),
        ( write_term(Salida, Opinion, [quoted(true), fullstop(true), nl(true)]) ),
        close(Salida)
    ),
    format('OK', []).



% Lee todas las opiniones almacenadas en bdc.pl y las devuelve como JSON.
listar_opiniones :-
    ruta_bdc(Bdc),
    setup_call_cleanup(
        open(Bdc, read, Stream, [encoding(utf8)]),
        leer_opiniones(Stream, Opiniones),
        close(Stream)
    ),
    json_write_dict(current_output, _{opiniones:Opiniones}), nl.

leer_opiniones(Stream, Opiniones) :-
    read_term(Stream, Termino, []),
    ( Termino == end_of_file -> Opiniones = []
    ; Termino = opinion(Producto, Cliente, Calificacion, Comentario, Imagen) ->
        Opiniones = [_{producto:Producto, nombre:Cliente, calificacion:Calificacion, comentario:Comentario, imagen:Imagen}|Resto],
        leer_opiniones(Stream, Resto)
    ; leer_opiniones(Stream, Opiniones)
    ).

% Elimina una sola opinion por su posicion, conservando los demas terminos.
eliminar_opinion(Indice) :-
    integer(Indice), Indice >= 0,
    ruta_bdc(Bdc),
    setup_call_cleanup(open(Bdc, read, S, [encoding(utf8)]), leer_terminos(S, Terminos), close(S)),
    quitar_opinion(Terminos, Indice, Restantes),
    atom_concat(Bdc, '.tmp', Temporal),
    setup_call_cleanup(open(Temporal, write, O, [encoding(utf8)]),
        (format(O, '% Formato: opinion(Producto, Cliente, Calificacion, Comentario, URLImagen).~n', []),
         forall(member(T, Restantes), write_term(O,T,[quoted(true),fullstop(true),nl(true)]))), close(O)),
    rename_file(Temporal, Bdc),
    format('OK', []).

leer_terminos(S, Ts) :-
    read_term(S,T,[]),
    (T == end_of_file -> Ts = []; Ts = [T|R], leer_terminos(S,R)).

quitar_opinion([T|R], I, Resultado) :-
    ( T = opinion(_,_,_,_,_) ->
        ( I =:= 0 -> Resultado = R
        ; J is I-1, Resultado = [T|Otros], quitar_opinion(R,J,Otros))
    ; Resultado = [T|Otros], quitar_opinion(R,I,Otros)).
