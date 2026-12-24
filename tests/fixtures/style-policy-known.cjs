// #238 permits only the raised focus background of filled text inputs.
// Pointer presses may focus the input as well. Every other property must match.
function isFocusBackground(look, state, property, focused) {
  return ['text-field-fill', 'text-area-fill'].includes(look)
    && ['pressed', 'focus'].includes(state) && focused && property === 'background-color';
}

module.exports = { isFocusBackground };
