export function quantitySelect(max:number,initial=1,price?:number) {
  const control=document.createElement('select')
  control.className='item-quantity'
  control.setAttribute('aria-label','Miktar')
  for(let amount=1;amount<=max;amount++) {
    control.add(new Option(price ? amount+' · '+amount*price+' altın' : String(amount),String(amount)))
  }
  control.value=String(initial)
  return control
}
export function chosenQuantity(button:HTMLElement) {
  const control=button.parentElement?.querySelector<HTMLSelectElement>('.item-quantity')
  return control ? Number(control.value) : undefined
}
