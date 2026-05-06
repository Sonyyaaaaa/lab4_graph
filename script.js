let gl;

// Глобальні змінні стану (Вимога 1: початковий кут 30 градусів)
let angleY = 30; // Обертання всієї сцени навколо Y
let angleX = 30; // Початковий нахил X для кращого огляду
let lidAngle = 0; // Кут відкриття кришки (0 = закрита)

// Програми та локації
let program1, program2;
let crateInfo = {}, lidInfo = {};

// Дані геометрії (Куб від -0.5 до 0.5)
const vertices = new Float32Array([
    // Передня грань
    -0.5, -0.5,  0.5,   0.5, -0.5,  0.5,   0.5,  0.5,  0.5,  -0.5,  0.5,  0.5,
    // Задня грань
    -0.5, -0.5, -0.5,  -0.5,  0.5, -0.5,   0.5,  0.5, -0.5,   0.5, -0.5, -0.5,
    // Верхня грань
    -0.5,  0.5, -0.5,  -0.5,  0.5,  0.5,   0.5,  0.5,  0.5,   0.5,  0.5, -0.5,
    // Нижня грань
    -0.5, -0.5, -0.5,   0.5, -0.5, -0.5,   0.5, -0.5,  0.5,  -0.5, -0.5,  0.5,
    // Права грань
     0.5, -0.5, -0.5,   0.5,  0.5, -0.5,   0.5,  0.5,  0.5,   0.5, -0.5,  0.5,
    // Ліва грань
    -0.5, -0.5, -0.5,  -0.5, -0.5,  0.5,  -0.5,  0.5,  0.5,  -0.5,  0.5, -0.5,
]);

// Довільні кольори для граней (Вимога 2)
const colors = new Float32Array([
    1.0, 0.0, 0.0,  1.0, 0.0, 0.0,  1.0, 0.0, 0.0,  1.0, 0.0, 0.0, // Червоний
    0.0, 1.0, 0.0,  0.0, 1.0, 0.0,  0.0, 1.0, 0.0,  0.0, 1.0, 0.0, // Зелений
    0.0, 0.0, 1.0,  0.0, 0.0, 1.0,  0.0, 0.0, 1.0,  0.0, 0.0, 1.0, // Синій
    1.0, 1.0, 0.0,  1.0, 1.0, 0.0,  1.0, 1.0, 0.0,  1.0, 1.0, 0.0, // Жовтий
    0.0, 1.0, 1.0,  0.0, 1.0, 1.0,  0.0, 1.0, 1.0,  0.0, 1.0, 1.0, // Блакитний
    1.0, 0.0, 1.0,  1.0, 0.0, 1.0,  1.0, 0.0, 1.0,  1.0, 0.0, 1.0  // Фіолетовий
]);

const indices = new Uint16Array([
    0,  1,  2,      0,  2,  3,    // front
    4,  5,  6,      4,  6,  7,    // back
    8,  9,  10,     8,  10, 11,   // top
    12, 13, 14,     12, 14, 15,   // bottom
    16, 17, 18,     16, 18, 19,   // right
    20, 21, 22,     20, 22, 23    // left
]);

// --- ДОПОМІЖНІ МАТЕМАТИЧНІ ФУНКЦІЇ ДЛЯ МАТРИЦЬ ---

function createIdentityMat() {
    return new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
    ]);
}

function multiplyMatrices(a, b) {
    let out = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            out[i * 4 + j] = 
                b[i * 4 + 0] * a[0 * 4 + j] +
                b[i * 4 + 1] * a[1 * 4 + j] +
                b[i * 4 + 2] * a[2 * 4 + j] +
                b[i * 4 + 3] * a[3 * 4 + j];
        }
    }
    return out;
}

// Вимога 3c: Функція для обробки буферів атрибутів
function passAttribData(data, att_buffer, loc, size) {
    gl.bindBuffer(gl.ARRAY_BUFFER, att_buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(loc);
}

// Вимога 3b: Функція перспективи (на основі наданої в завданні формули)
function perspective(aspect, fov, near, far, loc) {
    let fovRad = (fov / 2) * Math.PI / 180;
    let pa = 1.0 / (aspect * Math.tan(fovRad));
    let pb = 1.0 / Math.tan(fovRad);
    let pc = -(far + near) / (far - near);
    let pd = -(2.0 * far * near) / (far - near);
    
    let persMat = new Float32Array([
        pa,  0.0, 0.0,  0.0,
        0.0, pb,  0.0,  0.0,
        0.0, 0.0, pc,  -1.0,
        0.0, 0.0, pd,   0.0
    ]);
    return persMat; 
}

// Вимога 3a: Функції трансформації
function rotate_Y(mat, thetaY) {
    let rad = thetaY * Math.PI / 180;
    let c = Math.cos(rad);
    let s = Math.sin(rad);
    let rotMat = new Float32Array([
        c, 0, -s, 0,
        0, 1,  0, 0,
        s, 0,  c, 0,
        0, 0,  0, 1
    ]);
    return multiplyMatrices(mat, rotMat);
}

function rotate_X(mat, thetaX) {
    let rad = thetaX * Math.PI / 180;
    let c = Math.cos(rad);
    let s = Math.sin(rad);
    let rotMat = new Float32Array([
        1, 0,  0, 0,
        0, c,  s, 0,
        0, -s, c, 0,
        0, 0,  0, 1
    ]);
    return multiplyMatrices(mat, rotMat);
}

function translateMat(mat, tx, ty, tz) {
    let transMat = new Float32Array([
        1,  0,  0,  0,
        0,  1,  0,  0,
        0,  0,  1,  0,
        tx, ty, tz, 1
    ]);
    return multiplyMatrices(mat, transMat);
}

function scaleMat(mat, sx, sy, sz) {
    let scaleM = new Float32Array([
        sx, 0,  0,  0,
        0, sy,  0,  0,
        0,  0, sz,  0,
        0,  0,  0,  1
    ]);
    return multiplyMatrices(mat, scaleM);
}

// --- ІНІЦІАЛІЗАЦІЯ ---

function compileShader(type, id) {
    let source = document.getElementById(id).text;
    let shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("Помилка компіляції шейдера:", gl.getShaderInfoLog(shader));
    }
    return shader;
}

function createProgram() {
    let vShader = compileShader(gl.VERTEX_SHADER, "vertex-shader");
    let fShader = compileShader(gl.FRAGMENT_SHADER, "fragment-shader");
    let prog = gl.createProgram();
    gl.attachShader(prog, vShader);
    gl.attachShader(prog, fShader);
    gl.linkProgram(prog);
    return prog;
}

// Вимога: Функція initGL_1 для ящика
function initGL_1() {
    program1 = createProgram();
    
    crateInfo.vBuffer = gl.createBuffer();
    crateInfo.cBuffer = gl.createBuffer();
    crateInfo.iBuffer = gl.createBuffer();
    
    crateInfo.a_position = gl.getAttribLocation(program1, "a_position");
    crateInfo.a_color = gl.getAttribLocation(program1, "a_color");
    crateInfo.u_matrix = gl.getUniformLocation(program1, "u_matrix");

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, crateInfo.iBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
}

// Вимога: Функція initGL_2 для кришки
function initGL_2() {
    program2 = createProgram();
    
    lidInfo.vBuffer = gl.createBuffer();
    lidInfo.cBuffer = gl.createBuffer();
    lidInfo.iBuffer = gl.createBuffer();
    
    lidInfo.a_position = gl.getAttribLocation(program2, "a_position");
    lidInfo.a_color = gl.getAttribLocation(program2, "a_color");
    lidInfo.u_matrix = gl.getUniformLocation(program2, "u_matrix");

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lidInfo.iBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
}

// --- ВІДМАЛЬОВКА ---

// Вимога: Функція малювання ящика
function draw_crate(projViewMatrix) {
    gl.useProgram(program1);
    
    passAttribData(vertices, crateInfo.vBuffer, crateInfo.a_position, 3);
    passAttribData(colors, crateInfo.cBuffer, crateInfo.a_color, 3);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, crateInfo.iBuffer);

    let modelMat = createIdentityMat();
    modelMat = rotate_X(modelMat, angleX);
    modelMat = rotate_Y(modelMat, angleY); // Обертання Y

    let finalMatrix = multiplyMatrices(projViewMatrix, modelMat);
    
    gl.uniformMatrix4fv(crateInfo.u_matrix, false, finalMatrix);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
}

// Вимога: Функція малювання кришки
function draw_lid(projViewMatrix) {
    gl.useProgram(program2);
    
    passAttribData(vertices, lidInfo.vBuffer, lidInfo.a_position, 3);
    passAttribData(colors, lidInfo.cBuffer, lidInfo.a_color, 3);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lidInfo.iBuffer);

    let modelMat = createIdentityMat();
    
    // 1. Базове обертання сцени (обертається разом із ящиком)
    modelMat = rotate_X(modelMat, angleX);
    modelMat = rotate_Y(modelMat, angleY);

    // 2. Логіка відкриття кришки (шарнір ззаду зверху)
    modelMat = translateMat(modelMat, 0.0, 0.5, 0.0);
    modelMat = translateMat(modelMat, 0.0, 0.0, -0.5);
    modelMat = rotate_X(modelMat, -lidAngle); // Відкриття/закриття
    modelMat = translateMat(modelMat, 0.0, 0.0, 0.5);

    // 3. Масштабування (кришка тонша)
    modelMat = scaleMat(modelMat, 1.0, 0.05, 1.0);
    modelMat = translateMat(modelMat, 0.0, 0.5, 0.0);

    let finalMatrix = multiplyMatrices(projViewMatrix, modelMat);
    
    gl.uniformMatrix4fv(lidInfo.u_matrix, false, finalMatrix);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
}

// Головна функція рендеру
function render() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    let aspect = gl.canvas.width / gl.canvas.height;
    let persMat = perspective(aspect, 60.0, 0.1, 100.0, null);
    
    // Позиція камери
    let viewMat = createIdentityMat();
    viewMat = translateMat(viewMat, 0, 0, -2.5); 

    let projViewMatrix = multiplyMatrices(persMat, viewMat);

    draw_crate(projViewMatrix);
    draw_lid(projViewMatrix);
}

// Обробка натискань клавіатури
function handleKeyDown(event) {
    switch(event.key) {
        case "ArrowLeft":
            angleY -= 5; // Обертання сцени вліво
            break;
        case "ArrowRight":
            angleY += 5; // Обертання сцени вправо
            break;
        case "ArrowUp":
            lidAngle = Math.min(lidAngle + 5, 130); // Відкрити кришку
            break;
        case "ArrowDown":
            lidAngle = Math.max(lidAngle - 5, 0); // Закрити кришку
            break;
    }
    render();
}

// Точка входу
function main() {
    const canvas = document.getElementById("webgl-canvas");
    gl = canvas.getContext("webgl");

    if (!gl) {
        alert("WebGL не підтримується!");
        return;
    }

    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.9, 0.9, 0.9, 1.0);

    initGL_1();
    initGL_2();

    window.addEventListener('keydown', handleKeyDown);

    render();
}

// Запуск після завантаження сторінки
window.onload = main;