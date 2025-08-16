// Test para funciones helper que podrían estar en utils
describe('Helper Functions', () => {
  describe('Date Helpers', () => {
    it('debería manejar fechas correctamente', () => {
      const testDate = new Date('2024-01-01');
      expect(testDate).toBeInstanceOf(Date);
      expect(testDate.getFullYear()).toBe(2024);
    });

    it('debería calcular diferencias de fechas', () => {
      const date1 = new Date('2024-01-01');
      const date2 = new Date('2024-01-02');
      const diff = date2.getTime() - date1.getTime();
      expect(diff).toBeGreaterThan(0);
    });

    it('debería formatear fechas ISO', () => {
      const testDate = new Date('2024-01-01T00:00:00Z');
      const isoString = testDate.toISOString();
      expect(isoString).toContain('2024-01-01');
    });
  });

  describe('Array Helpers', () => {
    it('debería validar arrays vacíos', () => {
      const emptyArray: any[] = [];
      expect(Array.isArray(emptyArray)).toBe(true);
      expect(emptyArray.length).toBe(0);
    });

    it('debería filtrar arrays', () => {
      const numbers = [1, 2, 3, 4, 5];
      const evens = numbers.filter(n => n % 2 === 0);
      expect(evens).toEqual([2, 4]);
    });

    it('debería mapear arrays', () => {
      const numbers = [1, 2, 3];
      const doubled = numbers.map(n => n * 2);
      expect(doubled).toEqual([2, 4, 6]);
    });
  });

  describe('Object Helpers', () => {
    it('debería validar propiedades de objetos', () => {
      const testObj = { name: 'Test', id: 1 };
      expect(testObj).toHaveProperty('name');
      expect(testObj).toHaveProperty('id');
      expect(testObj.name).toBe('Test');
    });

    it('debería clonar objetos', () => {
      const original = { name: 'Original', nested: { value: 1 } };
      const clone = { ...original, nested: { ...original.nested } };
      clone.name = 'Modified';
      clone.nested.value = 2;
      
      expect(original.name).toBe('Original');
      expect(original.nested.value).toBe(1);
      expect(clone.name).toBe('Modified');
      expect(clone.nested.value).toBe(2);
    });

    it('debería validar tipos de datos', () => {
      expect(typeof 'string').toBe('string');
      expect(typeof 123).toBe('number');
      expect(typeof true).toBe('boolean');
      expect(typeof {}).toBe('object');
      expect(typeof []).toBe('object');
      expect(Array.isArray([])).toBe(true);
    });
  });

  describe('String Helpers', () => {
    it('debería validar strings vacíos', () => {
      expect(''.length).toBe(0);
      expect('hello'.length).toBe(5);
    });

    it('debería transformar strings', () => {
      expect('HELLO'.toLowerCase()).toBe('hello');
      expect('hello'.toUpperCase()).toBe('HELLO');
      expect('  hello  '.trim()).toBe('hello');
    });

    it('debería buscar en strings', () => {
      expect('hello world'.includes('world')).toBe(true);
      expect('hello world'.indexOf('world')).toBe(6);
      expect('hello world'.startsWith('hello')).toBe(true);
      expect('hello world'.endsWith('world')).toBe(true);
    });
  });

  describe('Validation Helpers', () => {
    it('debería validar emails básicos', () => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      expect(emailRegex.test('test@example.com')).toBe(true);
      expect(emailRegex.test('invalid-email')).toBe(false);
    });

    it('debería validar números', () => {
      expect(Number.isInteger(1)).toBe(true);
      expect(Number.isInteger(1.5)).toBe(false);
      expect(Number.isNaN(NaN)).toBe(true);
      expect(Number.isNaN(1)).toBe(false);
    });

    it('debería validar ranges', () => {
      const inRange = (value: number, min: number, max: number) => value >= min && value <= max;
      expect(inRange(5, 1, 10)).toBe(true);
      expect(inRange(15, 1, 10)).toBe(false);
    });
  });
});
